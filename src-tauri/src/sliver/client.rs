/// Sliver C2 client — dual-mode:
///
/// 1. **gRPC mode** (preferred): connects directly to Sliver's gRPC server at port 31337
///    using mTLS certificates from the operator .cfg file.  All RPC calls go through tonic.
///
/// 2. **CLI bridge mode** (fallback): shells out to `sliver-client` binary via stdin/stdout,
///    parsing JSON output.  Used when proto files aren't compiled or gRPC fails.
///
/// The module exposes a single `SliverClient` that both modes share the same API through.

use anyhow::{anyhow, bail, Context, Result};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use serde_json::Value;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::process::{Child, ChildStdin, ChildStdout};
use tokio::sync::Mutex;
use tracing::{debug, error, info, warn};

use crate::sliver::types::*;

// ─── Config file parsing ──────────────────────────────────────────────────

/// Parse a Sliver operator config file (JSON format used since Sliver v1.5)
pub fn parse_server_config(raw: &str) -> Result<SliverServerConfig> {
    let v: Value = serde_json::from_str(raw).context("Invalid JSON in server config")?;

    Ok(SliverServerConfig {
        operator: v["operator"]
            .as_str()
            .ok_or_else(|| anyhow!("missing operator field"))?
            .to_string(),
        lhost: v["lhost"]
            .as_str()
            .ok_or_else(|| anyhow!("missing lhost field"))?
            .to_string(),
        lport: v["lport"]
            .as_u64()
            .ok_or_else(|| anyhow!("missing lport field"))? as u16,
        token: v["token"].as_str().unwrap_or("").to_string(),
        ca_certificate: v["caCertificate"]
            .as_str()
            .ok_or_else(|| anyhow!("missing caCertificate"))?
            .to_string(),
        certificate: v["certificate"]
            .as_str()
            .ok_or_else(|| anyhow!("missing certificate"))?
            .to_string(),
        private_key: v["privateKey"]
            .as_str()
            .ok_or_else(|| anyhow!("missing privateKey"))?
            .to_string(),
    })
}

// ─── gRPC client ──────────────────────────────────────────────────────────

/// Build a `tonic` channel with mutual TLS from the server config.
/// The channel is used to construct stub clients for each service.
///
/// NOTE: Actual tonic stub generation requires proto compilation in build.rs.
///       When protos are available this function creates a real mTLS channel.
///       Until then it returns a placeholder that triggers CLI-bridge fallback.
pub async fn build_grpc_channel(config: &SliverServerConfig) -> Result<tonic::transport::Channel> {
    use tonic::transport::{Certificate, ClientTlsConfig, Identity};

    let ca = Certificate::from_pem(config.ca_certificate.as_bytes());
    let client_cert = config.certificate.as_bytes().to_vec();
    let client_key = config.private_key.as_bytes().to_vec();
    let identity = Identity::from_pem(client_cert, client_key);

    let tls = ClientTlsConfig::new()
        .ca_certificate(ca)
        .identity(identity)
        // Sliver server uses operator name as the TLS SNI
        .domain_name(&config.operator);

    let endpoint = tonic::transport::Endpoint::new(format!(
        "https://{}:{}",
        config.lhost, config.lport
    ))?
    .tls_config(tls)?
    .connect_timeout(std::time::Duration::from_secs(10))
    .timeout(std::time::Duration::from_secs(30));

    let channel = endpoint.connect().await.context("gRPC connect failed")?;
    info!("gRPC channel established to {}:{}", config.lhost, config.lport);
    Ok(channel)
}

// ─── CLI bridge ───────────────────────────────────────────────────────────

/// Manages a long-lived `sliver-client` child process used as CLI bridge.
pub struct CliBridge {
    child: Child,
    stdin: ChildStdin,
    stdout: Arc<Mutex<BufReader<ChildStdout>>>,
}

impl CliBridge {
    /// Spawn `sliver-client` with the given config path.
    /// Sliver-client must be already authenticated / have a valid config.
    pub async fn spawn(binary_path: &str, config_path: &str) -> Result<Self> {
        use tokio::process::Command;

        let mut child = Command::new(binary_path)
            .arg("--config")
            .arg(config_path)
            .stdin(std::process::Stdio::piped())
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::null())
            .spawn()
            .with_context(|| format!("Failed to spawn sliver-client at {binary_path}"))?;

        let stdin = child
            .stdin
            .take()
            .ok_or_else(|| anyhow!("Failed to open stdin"))?;
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| anyhow!("Failed to open stdout"))?;

        info!("sliver-client spawned");

        Ok(Self {
            child,
            stdin,
            stdout: Arc::new(Mutex::new(BufReader::new(stdout))),
        })
    }

    /// Send a command string and return the first complete JSON line back.
    /// Sliver-client in JSON output mode (`--json`) outputs one JSON object per response.
    pub async fn run_json_cmd(&mut self, cmd: &str) -> Result<Value> {
        let line = format!("{}\n", cmd);
        self.stdin
            .write_all(line.as_bytes())
            .await
            .context("Write to sliver-client stdin failed")?;
        self.stdin.flush().await?;

        let mut reader = self.stdout.lock().await;
        let mut response = String::new();
        reader
            .read_line(&mut response)
            .await
            .context("Read from sliver-client stdout failed")?;

        let v: Value = serde_json::from_str(response.trim())
            .with_context(|| format!("JSON parse failed for: {response}"))?;

        if let Some(err) = v.get("error").and_then(|e| e.as_str()) {
            if !err.is_empty() {
                bail!("Sliver error: {err}");
            }
        }

        Ok(v)
    }

    pub async fn kill(&mut self) {
        let _ = self.child.kill().await;
    }
}

// ─── Unified client ───────────────────────────────────────────────────────

/// Unified Sliver client — attempts gRPC first, falls back to CLI bridge.
/// All command handlers call through here.
pub struct SliverClient {
    pub config: SliverServerConfig,
    /// gRPC channel if available
    pub channel: Option<tonic::transport::Channel>,
    /// CLI bridge if gRPC unavailable
    pub cli: Option<Arc<Mutex<CliBridge>>>,
}

impl SliverClient {
    pub async fn connect(config: SliverServerConfig, binary_path: &str) -> Result<Self> {
        // Try gRPC first
        match build_grpc_channel(&config).await {
            Ok(ch) => {
                info!("Using gRPC transport");
                return Ok(Self {
                    config,
                    channel: Some(ch),
                    cli: None,
                });
            }
            Err(e) => {
                warn!("gRPC channel failed ({e}), falling back to CLI bridge");
            }
        }

        // Fallback: write a temp config and spawn CLI
        let tmp_cfg = write_temp_config(&config)?;
        let bridge = CliBridge::spawn(binary_path, &tmp_cfg).await?;
        Ok(Self {
            config,
            channel: None,
            cli: Some(Arc::new(Mutex::new(bridge))),
        })
    }

    pub fn is_grpc(&self) -> bool {
        self.channel.is_some()
    }

    /// Execute an arbitrary command via CLI bridge (always available as fallback).
    pub async fn cli_cmd(&self, cmd: &str) -> Result<Value> {
        let cli = self
            .cli
            .as_ref()
            .ok_or_else(|| anyhow!("CLI bridge not active"))?;
        let mut guard = cli.lock().await;
        guard.run_json_cmd(cmd).await
    }
}

fn write_temp_config(cfg: &SliverServerConfig) -> Result<String> {
    let tmp = std::env::temp_dir().join("sliver-ui-server.cfg");
    let json = serde_json::json!({
        "operator": cfg.operator,
        "lhost": cfg.lhost,
        "lport": cfg.lport,
        "token": cfg.token,
        "caCertificate": cfg.ca_certificate,
        "certificate": cfg.certificate,
        "privateKey": cfg.private_key,
    });
    std::fs::write(&tmp, json.to_string())?;
    Ok(tmp.to_string_lossy().to_string())
}
