use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{Socks5Proxy, SockTabEntry, Tunnel};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: Netstat(NetstatReq { request, tcp, udp, ipv4, ipv6, listening })
#[tauri::command]
pub async fn netstat(
    id: String,
    tcp: bool, udp: bool, ipv4: bool, ipv6: bool, listening: bool,
    state: AppStateGuard<'_>,
) -> Result<Vec<SockTabEntry>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: StartPortfwd(PortfwdReq { request, remote_addr, bind_addr }) → Tunnel
#[tauri::command]
pub async fn port_forward_add(
    id: String, remote_addr: String, local_addr: String,
    state: AppStateGuard<'_>,
) -> Result<Tunnel, String> {
    let g = state.lock().await; check(&g)?;
    Ok(Tunnel { id: 0, session_id: id, local_addr, remote_addr })
}

/// gRPC: StopPortfwd(PortfwdReq { request, id })
#[tauri::command]
pub async fn port_forward_rm(
    id: String, tunnel_id: u64,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: GetPortfwds(Empty {}) — filter by session
#[tauri::command]
pub async fn list_port_forwards(id: String, state: AppStateGuard<'_>) -> Result<Vec<Tunnel>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: StartSocks5(Socks5Req { request, host, port })
#[tauri::command]
pub async fn socks5_start(
    id: String, host: String, port: u32,
    state: AppStateGuard<'_>,
) -> Result<Socks5Proxy, String> {
    let g = state.lock().await; check(&g)?;
    Ok(Socks5Proxy { id: 0, session_id: id, host, port, username: String::new(), password: String::new() })
}

/// gRPC: StopSocks5(Socks5Req { request, id })
#[tauri::command]
pub async fn socks5_stop(id: String, proxy_id: u64, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: GetSocks(Empty {}) — filter by session
#[tauri::command]
pub async fn list_socks5(id: String, state: AppStateGuard<'_>) -> Result<Vec<Socks5Proxy>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}
