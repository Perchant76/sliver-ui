use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{PrivInfo, RunAsOutput, Token};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: GetPrivs(GetPrivsReq { request })
#[tauri::command]
pub async fn get_privs(id: String, state: AppStateGuard<'_>) -> Result<PrivInfo, String> {
    let g = state.lock().await; check(&g)?;
    Ok(PrivInfo { privileges: vec![], process_integrity: "Medium".into() })
}

/// gRPC: MakeToken(MakeTokenReq { request, username, password, domain, logon_type })
#[tauri::command]
pub async fn make_token(
    id: String, username: String, password: String, domain: String,
    state: AppStateGuard<'_>,
) -> Result<Token, String> {
    let g = state.lock().await; check(&g)?;
    Ok(Token { token_id: 0, username })
}

/// gRPC: StealToken(StealTokenReq { request, pid })
#[tauri::command]
pub async fn steal_token(id: String, pid: u32, state: AppStateGuard<'_>) -> Result<Token, String> {
    let g = state.lock().await; check(&g)?;
    Ok(Token { token_id: 0, username: String::new() })
}

/// gRPC: RevokeToken(RevokeTokenReq { request })
#[tauri::command]
pub async fn revoke_token(id: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: GetSystem(GetSystemReq { request, hosting_process }) — SYSTEM escalation
#[tauri::command]
pub async fn get_system(id: String, process: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: RunAs(RunAsReq { request, username, process_name, args, domain, password, hide_window })
#[tauri::command]
pub async fn run_as(
    id: String, username: String, process_name: String, args: String,
    domain: String, password: String, hide_window: bool,
    state: AppStateGuard<'_>,
) -> Result<RunAsOutput, String> {
    let g = state.lock().await; check(&g)?;
    Ok(RunAsOutput { stdout: String::new(), stderr: String::new() })
}

/// gRPC: Impersonate(ImpersonateReq { request, username })
#[tauri::command]
pub async fn impersonate(id: String, username: String, process: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: RevToSelf(RevToSelfReq { request })
#[tauri::command]
pub async fn rev2self(id: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}
