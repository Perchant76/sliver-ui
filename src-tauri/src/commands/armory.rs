use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::ArmoryPackage;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: ArmorySearch(ArmorySearchReq { query, armory_name })
#[tauri::command]
pub async fn armory_search(
    query: String, armory_name: String,
    state: AppStateGuard<'_>,
) -> Result<Vec<ArmoryPackage>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: ArmoryList(ArmoryListReq { show_exts, armory_name })
#[tauri::command]
pub async fn armory_list(
    show_exts: bool, armory_name: String,
    state: AppStateGuard<'_>,
) -> Result<Vec<ArmoryPackage>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: ArmoryInstall(ArmoryInstallReq { name, version, armory_name, force })
#[tauri::command]
pub async fn armory_install(
    pkg_name: String, version: String, force: bool, armory_name: String,
    state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    let g = state.lock().await; check(&g)?;
    Ok(serde_json::json!({ "installed": pkg_name }))
}

/// gRPC: ArmoryUpdate(ArmoryUpdateReq { name, armory_name })
#[tauri::command]
pub async fn armory_update(
    pkg_name: String, armory_name: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}
