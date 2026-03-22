use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{Beacon, BeaconTask, TaskResult};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

/// gRPC: GetBeacons(Empty {})
#[tauri::command]
pub async fn list_beacons(state: AppStateGuard<'_>) -> Result<Vec<Beacon>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(guard.beacons.values().cloned().collect())
}

/// gRPC: GetBeacon(Beacon { id })
#[tauri::command]
pub async fn get_beacon(id: String, state: AppStateGuard<'_>) -> Result<Beacon, String> {
    let guard = state.lock().await;
    guard
        .beacons
        .get(&id)
        .cloned()
        .ok_or_else(|| format!("Beacon {id} not found"))
}

/// gRPC: KillBeacon(KillBeaconReq { id, force })
#[tauri::command]
pub async fn kill_beacon(
    id: String,
    force: bool,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC
    Ok(true)
}

/// gRPC: UpdateBeacon(Beacon { id, name })
#[tauri::command]
pub async fn rename_beacon(
    id: String,
    name: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let mut guard = state.lock().await;
    if let Some(b) = guard.beacons.get_mut(&id) {
        b.name = name;
    }
    Ok(true)
}

/// gRPC: GetBeaconTasks(Beacon { id })
#[tauri::command]
pub async fn list_beacon_tasks(
    id: String,
    state: AppStateGuard<'_>,
) -> Result<Vec<BeaconTask>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC GetBeaconTasks
    Ok(vec![])
}

/// gRPC: GetBeaconTaskContent(BeaconTask { id })
#[tauri::command]
pub async fn get_beacon_task_result(
    task_id: String,
    state: AppStateGuard<'_>,
) -> Result<TaskResult, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC
    Ok(TaskResult {
        id: task_id,
        output: String::new(),
        err: String::new(),
    })
}
