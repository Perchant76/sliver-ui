/// gRPC helper layer for Sliver C2.
///
/// This module provides:
/// 1. `GrpcChannel` — a reusable mTLS tonic channel built from AppState credentials
/// 2. `call_grpc!` — a macro that either uses gRPC (when proto stubs present) or
///    falls back to CLI JSON output
/// 3. Conversion helpers between Sliver protobuf types and our internal types
///
/// ## How to wire a new command once protos are compiled
///
/// ```rust
/// use crate::sliver::grpc::grpc_channel;
///
/// pub async fn list_sessions(state: AppStateGuard<'_>) -> Result<Vec<Session>, String> {
///     let ch = grpc_channel(&state).await?;
///     let mut client = SliverRpcClient::new(ch);
///     let resp = client
///         .get_sessions(tonic::Request::new(commonpb::Empty {}))
///         .await
///         .map_err(|e| e.to_string())?;
///     Ok(resp.into_inner().sessions.into_iter().map(session_from_proto).collect())
/// }
/// ```

use std::sync::Arc;
use anyhow::{Context, Result};
use tauri::State;
use tokio::sync::Mutex;
use tonic::transport::Channel;

use crate::state::{AppState, GrpcState};

/// Build a tonic Channel from the credentials stored in AppState.
/// This is fast (channels are cheaply clonable after first dial).
pub async fn grpc_channel(state: &State<'_, Arc<Mutex<AppState>>>) -> Result<Channel, String> {
    use tonic::transport::{Certificate, ClientTlsConfig, Identity};

    let guard = state.lock().await;
    match &guard.grpc_state {
        GrpcState::Connected {
            endpoint,
            ca_cert_pem,
            client_cert_pem,
            client_key_pem,
            ..
        } => {
            let ca       = Certificate::from_pem(ca_cert_pem);
            let identity = Identity::from_pem(client_cert_pem, client_key_pem);
            let tls      = ClientTlsConfig::new()
                .ca_certificate(ca)
                .identity(identity);

            tonic::transport::Endpoint::new(endpoint.clone())
                .map_err(|e| e.to_string())?
                .tls_config(tls)
                .map_err(|e| e.to_string())?
                .connect()
                .await
                .map_err(|e| format!("gRPC connect: {e}"))
        }
        _ => Err("Not connected to Sliver server".into()),
    }
}

// ─── Proto conversion helpers ─────────────────────────────────────────────
// These functions convert generated protobuf types → our internal Rust structs.
// Uncomment and complete once `cargo build` generates the proto code.

/*
use crate::sliver::generated::clientpb;
use crate::sliver::types::*;

pub fn session_from_proto(s: clientpb::Session) -> Session {
    Session {
        id:                 s.id,
        name:               s.name,
        hostname:           s.hostname,
        username:           s.username,
        uid:                s.uid,
        gid:                s.gid,
        os:                 s.os,
        arch:               s.arch,
        transport:          s.transport,
        remote_address:     s.remote_address,
        pid:                s.pid,
        filename:           s.filename,
        last_checkin:       s.last_checkin
            .map(|t| chrono::DateTime::from_timestamp(t.seconds, 0)
                .map(|dt| dt.format("%Y-%m-%d %H:%M:%S UTC").to_string())
                .unwrap_or_default())
            .unwrap_or_default(),
        active_c2:          s.active_c2,
        version:            s.version,
        evasion_techniques: vec![],
        reconnect_interval: s.reconnect_interval,
        proxy_url:          s.proxy_url,
        burned:             s.burned,
        extensions:         s.extensions,
        config_id:          s.config_id,
        locale:             s.locale,
        first_contact:      s.first_contact
            .map(|t| chrono::DateTime::from_timestamp(t.seconds, 0)
                .map(|dt| dt.format("%Y-%m-%d %H:%M:%S UTC").to_string())
                .unwrap_or_default())
            .unwrap_or_default(),
        is_dead:            s.is_dead,
    }
}

pub fn beacon_from_proto(b: clientpb::Beacon) -> Beacon {
    Beacon {
        id:                     b.id,
        name:                   b.name,
        hostname:               b.hostname,
        username:               b.username,
        uid:                    b.uid,
        gid:                    b.gid,
        os:                     b.os,
        arch:                   b.arch,
        transport:              b.transport,
        remote_address:         b.remote_address,
        pid:                    b.pid,
        filename:               b.filename,
        last_checkin:           format_timestamp(b.last_checkin),
        next_checkin:           format_timestamp(b.next_checkin),
        active_c2:              b.active_c2,
        version:                b.version,
        reconnect_interval:     b.reconnect_interval,
        interval:               b.interval,
        jitter:                 b.jitter,
        tasks_count:            b.tasks_count,
        tasks_count_completed:  b.tasks_count_completed,
        locale:                 b.locale,
        first_contact:          format_timestamp(b.first_contact),
        is_dead:                b.is_dead,
    }
}

pub fn job_from_proto(j: clientpb::Job) -> Job {
    Job {
        id:           j.id,
        name:         j.name,
        description:  j.description,
        protocol:     j.protocol,
        port:         j.port as u16,
        domains:      j.domains,
        profile_name: j.profile_name,
    }
}

pub fn process_from_proto(p: sliverpb::Process) -> ProcessInfo {
    ProcessInfo {
        pid:        p.pid,
        ppid:       p.ppid,
        executable: p.executable,
        owner:      p.owner,
        arch:       p.arch,
        cmd_line:   p.cmd_line,
        is_canary:  p.is_canary,
        session_id: p.session_id,
        mem_usage:  p.mem_usage,
    }
}

pub fn file_info_from_proto(f: sliverpb::FileInfo) -> FileInfo {
    FileInfo {
        name:          f.name,
        path:          f.path,
        is_dir:        f.is_dir,
        size:          f.size,
        mode_string:   f.mode_string,
        modified_time: f.mod_time,
        sys_uid:       f.uid,
        sys_gid:       f.gid,
    }
}

fn format_timestamp(ts: Option<prost_types::Timestamp>) -> String {
    ts.and_then(|t| chrono::DateTime::from_timestamp(t.seconds, 0))
      .map(|dt| dt.format("%Y-%m-%d %H:%M:%S UTC").to_string())
      .unwrap_or_default()
}

/// Build a Sliver gRPC "request" header from a session ID.
/// Every session-scoped RPC wraps its payload in a Request with this header.
pub fn sliver_request(session_id: &str) -> commonpb::Request {
    commonpb::Request {
        session_id: session_id.to_string(),
        beacon_id:  String::new(),
        request_id: uuid::Uuid::new_v4().to_string(),
        timeout:    60,
        async_:     false,
    }
}

/// Same but for a beacon-scoped call (async task queued for next check-in).
pub fn beacon_request(beacon_id: &str, async_task: bool) -> commonpb::Request {
    commonpb::Request {
        session_id: String::new(),
        beacon_id:  beacon_id.to_string(),
        request_id: uuid::Uuid::new_v4().to_string(),
        timeout:    300,
        async_:     async_task,
    }
}
*/

// ─── CLI bridge helpers ───────────────────────────────────────────────────
// Used in fallback mode when gRPC stubs aren't compiled.

use serde_json::Value;

/// Parse a JSON array response from sliver-client --json output into
/// a Vec of deserialized values.
pub fn parse_json_list<T: serde::de::DeserializeOwned>(v: Value, key: &str) -> Result<Vec<T>> {
    v.get(key)
        .and_then(|a| a.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|item| serde_json::from_value(item.clone()).ok())
                .collect()
        })
        .context(format!("Missing '{key}' array in response"))
}

/// Format a duration in seconds to a human-readable string like "2m 15s"
pub fn fmt_duration(secs: i64) -> String {
    if secs < 60 {
        format!("{}s", secs)
    } else if secs < 3600 {
        format!("{}m {}s", secs / 60, secs % 60)
    } else {
        format!("{}h {}m", secs / 3600, (secs % 3600) / 60)
    }
}

/// Format bytes to human readable
pub fn fmt_bytes(bytes: i64) -> String {
    match bytes {
        b if b < 1024         => format!("{} B",   b),
        b if b < 1024 * 1024  => format!("{:.1} KB", b as f64 / 1024.0),
        b if b < 1024_i64.pow(3) => format!("{:.1} MB", b as f64 / (1024.0 * 1024.0)),
        b                     => format!("{:.1} GB", b as f64 / (1024.0_f64.powi(3))),
    }
}
