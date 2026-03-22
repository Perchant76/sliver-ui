use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::ProcessInfo;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: Ps(PsReq { request })
#[tauri::command]
pub async fn ps(id: String, state: AppStateGuard<'_>) -> Result<Vec<ProcessInfo>, String> {
    let g = state.lock().await; check(&g)?;
    // TODO: gRPC Ps
    Ok(vec![])
}

/// gRPC: Terminate(TerminateReq { request, pid, force })
#[tauri::command]
pub async fn kill_process(id: String, pid: i32, force: bool, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: ProcessDump(ProcessDumpReq { request, pid }) — returns raw minidump bytes
#[tauri::command]
pub async fn procdump(id: String, pid: i32, state: AppStateGuard<'_>) -> Result<Vec<u8>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}
