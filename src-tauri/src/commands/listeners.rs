use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::Job;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

/// gRPC: StartMTLSListener(MutualTLSListenerReq { host, port, persistent })
#[tauri::command]
pub async fn start_mtls_listener(
    host: String,
    port: u16,
    persistent: bool,
    state: AppStateGuard<'_>,
) -> Result<Job, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC StartMTLSListener
    Ok(Job {
        id: 0,
        name: format!("mtls/{host}:{port}"),
        description: "mTLS Listener".into(),
        protocol: "mtls".into(),
        port,
        domains: vec![],
        profile_name: String::new(),
    })
}

/// gRPC: StartWGListener(WGListenerReq { ... })
#[tauri::command]
pub async fn start_wg_listener(
    tun_ip: String,
    port: u16,
    n_port: u16,
    key_port: u16,
    persistent: bool,
    state: AppStateGuard<'_>,
) -> Result<Job, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(Job {
        id: 0,
        name: format!("wg/{tun_ip}:{port}"),
        description: "WireGuard Listener".into(),
        protocol: "wg".into(),
        port,
        domains: vec![],
        profile_name: String::new(),
    })
}

/// gRPC: StartHTTPListener(HTTPListenerReq { domain, host, port, secure, website, lets_encrypt, persistent })
#[tauri::command]
pub async fn start_http_listener(
    domain: String,
    host: String,
    port: u16,
    secure: bool,
    website: String,
    letsencrypt: bool,
    persistent: bool,
    state: AppStateGuard<'_>,
) -> Result<Job, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    let proto = if secure { "https" } else { "http" };
    Ok(Job {
        id: 0,
        name: format!("{proto}/{domain}:{port}"),
        description: format!("{} Listener", proto.to_uppercase()),
        protocol: proto.into(),
        port,
        domains: vec![domain],
        profile_name: website,
    })
}

/// gRPC: StartDNSListener(DNSListenerReq { domains, canaries, host, port, persistent })
#[tauri::command]
pub async fn start_dns_listener(
    domains: Vec<String>,
    canaries: bool,
    host: String,
    port: u16,
    persistent: bool,
    state: AppStateGuard<'_>,
) -> Result<Job, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(Job {
        id: 0,
        name: format!("dns/{host}:{port}"),
        description: "DNS Listener".into(),
        protocol: "dns".into(),
        port,
        domains,
        profile_name: String::new(),
    })
}

/// gRPC: StartTCPStagerListener(TCPPivotReq { ... })
#[tauri::command]
pub async fn start_tcp_stager_listener(
    host: String,
    port: u16,
    profile: String,
    state: AppStateGuard<'_>,
) -> Result<Job, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(Job {
        id: 0,
        name: format!("tcp-stager/{host}:{port}"),
        description: "TCP Stager".into(),
        protocol: "tcp".into(),
        port,
        domains: vec![],
        profile_name: profile,
    })
}

/// gRPC: GetJobs(Empty {})
#[tauri::command]
pub async fn list_jobs(state: AppStateGuard<'_>) -> Result<Vec<Job>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC GetJobs
    Ok(vec![])
}

/// gRPC: KillJob(KillJobReq { id })
#[tauri::command]
pub async fn kill_job(id: u32, state: AppStateGuard<'_>) -> Result<bool, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC KillJob
    Ok(true)
}
