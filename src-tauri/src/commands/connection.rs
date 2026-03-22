use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;
use tracing::{error, info};

use crate::sliver::client::parse_server_config;
use crate::sliver::types::{ConnectionStatus, Operator, ServerInfo};
use crate::state::{AppState, GrpcState};

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

/// Parse a .cfg file and establish a connection to the Sliver server.
/// Tries gRPC (mTLS) first; stores credentials in AppState on success.
#[tauri::command]
pub async fn connect_to_server(
    config_path: String,
    state: AppStateGuard<'_>,
) -> Result<ConnectionStatus, String> {
    let raw = std::fs::read_to_string(&config_path)
        .map_err(|e| format!("Cannot read config file: {e}"))?;

    let server_cfg = parse_server_config(&raw)
        .map_err(|e| format!("Invalid config format: {e}"))?;

    info!("Connecting to {}:{} as {}", server_cfg.lhost, server_cfg.lport, server_cfg.operator);

    let ca_bytes   = server_cfg.ca_certificate.as_bytes().to_vec();
    let cert_bytes = server_cfg.certificate.as_bytes().to_vec();
    let key_bytes  = server_cfg.private_key.as_bytes().to_vec();
    let endpoint   = format!("https://{}:{}", server_cfg.lhost, server_cfg.lport);
    let operator   = server_cfg.operator.clone();
    let host       = server_cfg.lhost.clone();
    let port       = server_cfg.lport;

    // Try gRPC — if it fails we still store creds so CLI bridge can use them
    let transport_mode = match crate::sliver::client::build_grpc_channel(&server_cfg).await {
        Ok(_)  => { info!("gRPC channel established");          "grpc" }
        Err(e) => { error!("gRPC failed ({e}), using CLI bridge"); "cli-bridge" }
    };

    let mut guard = state.lock().await;
    guard.server_config = Some(server_cfg);
    guard.grpc_state = GrpcState::Connected {
        host:             host.clone(),
        port,
        operator:         operator.clone(),
        endpoint,
        ca_cert_pem:      ca_bytes,
        client_cert_pem:  cert_bytes,
        client_key_pem:   key_bytes,
    };

    // Persist last-used config path
    guard.app_config.last_server_config = Some(config_path);
    let _ = guard.app_config.save();

    Ok(ConnectionStatus {
        connected: true,
        host:      Some(host),
        port:      Some(port),
        operator:  Some(operator),
        version:   Some(transport_mode.to_string()),
    })
}

#[tauri::command]
pub async fn disconnect_from_server(
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let mut guard = state.lock().await;
    guard.grpc_state = GrpcState::Disconnected;
    guard.server_config = None;
    guard.sessions.clear();
    guard.beacons.clear();
    info!("Disconnected from server");
    Ok(true)
}

#[tauri::command]
pub async fn get_connection_status(
    state: AppStateGuard<'_>,
) -> Result<ConnectionStatus, String> {
    let guard = state.lock().await;
    Ok(match &guard.grpc_state {
        GrpcState::Connected { host, port, operator, .. } => ConnectionStatus {
            connected: true,
            host:      Some(host.clone()),
            port:      Some(*port),
            operator:  Some(operator.clone()),
            version:   None,
        },
        _ => ConnectionStatus {
            connected: false,
            host:      None,
            port:      None,
            operator:  None,
            version:   None,
        },
    })
}

#[tauri::command]
pub async fn get_server_info(
    state: AppStateGuard<'_>,
) -> Result<ServerInfo, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected to server".into());
    }
    // gRPC: SliverRpcClient::get_version(Empty {})
    // Stub until proto files compiled:
    Ok(ServerInfo {
        version:     "1.5.x".into(),
        commit:      String::new(),
        dirty:       false,
        compiled_at: String::new(),
        os:          std::env::consts::OS.into(),
        arch:        std::env::consts::ARCH.into(),
    })
}

#[tauri::command]
pub async fn get_operator_list(
    state: AppStateGuard<'_>,
) -> Result<Vec<Operator>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // gRPC: GetOperators(Empty {})
    Ok(vec![])
}
