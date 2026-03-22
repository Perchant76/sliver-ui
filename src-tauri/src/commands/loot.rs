use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{Credential, LootEntry};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: LootAll(LootReq { type }) → LootContent
#[tauri::command]
pub async fn list_loot(state: AppStateGuard<'_>) -> Result<Vec<LootEntry>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: LootAdd(LootAddFileReq { name, file_type, credential_type, file })
#[tauri::command]
pub async fn add_loot(
    name: String, file_type: String, credential_type: String, data: Vec<u8>,
    state: AppStateGuard<'_>,
) -> Result<LootEntry, String> {
    let g = state.lock().await; check(&g)?;
    Ok(LootEntry {
        id: uuid::Uuid::new_v4().to_string(),
        name, file_type, credential_type,
        origin_name: String::new(),
        file: None,
    })
}

/// gRPC: LootContent(Loot { id })
#[tauri::command]
pub async fn get_loot(id: String, state: AppStateGuard<'_>) -> Result<LootEntry, String> {
    let g = state.lock().await; check(&g)?;
    Err(format!("Loot {id} not found"))
}

/// gRPC: LootRm(Loot { id })
#[tauri::command]
pub async fn delete_loot(id: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: Creds(CredsReq { operation_id })
#[tauri::command]
pub async fn all_creds(state: AppStateGuard<'_>) -> Result<Vec<Credential>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}
