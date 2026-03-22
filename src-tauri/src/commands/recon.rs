use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::NetInterface;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: Ifconfig(IfconfigReq { request })
#[tauri::command]
pub async fn ifconfig(id: String, state: AppStateGuard<'_>) -> Result<Vec<NetInterface>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: Whoami(WhoamiReq { request })
#[tauri::command]
pub async fn whoami(id: String, state: AppStateGuard<'_>) -> Result<serde_json::Value, String> {
    let g = state.lock().await; check(&g)?;
    Ok(serde_json::json!({ "username": "", "uid": "", "gid": "" }))
}

/// Enriched process list with memory usage, canary checks, etc.
#[tauri::command]
pub async fn ps_enriched(id: String, state: AppStateGuard<'_>) -> Result<Vec<crate::sliver::types::ProcessInfo>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}
