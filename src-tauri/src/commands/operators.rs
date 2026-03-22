use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::Operator;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: GetOperators(Empty {})
#[tauri::command]
pub async fn list_operators(state: AppStateGuard<'_>) -> Result<Vec<Operator>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: GenerateOperatorConfig(OperatorConfig { name, lhost, lport })
/// Returns raw JSON config bytes the new operator can use.
#[tauri::command]
pub async fn new_operator_config(
    name: String, lhost: String, lport: u16,
    state: AppStateGuard<'_>,
) -> Result<Vec<u8>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: KickOperator(KickOperatorReq { name })
#[tauri::command]
pub async fn kick_operator(name: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}
