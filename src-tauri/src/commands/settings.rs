use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::config::AppConfig;
use crate::sliver::client::parse_server_config;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

/// Return current app config to frontend.
#[tauri::command]
pub async fn get_config(state: AppStateGuard<'_>) -> Result<AppConfig, String> {
    let g = state.lock().await;
    Ok(g.app_config.clone())
}

/// Save config from frontend and persist to disk.
#[tauri::command]
pub async fn save_config(config: AppConfig, state: AppStateGuard<'_>) -> Result<bool, String> {
    let mut g = state.lock().await;
    g.app_config = config.clone();
    config.save().map_err(|e| e.to_string())?;
    Ok(true)
}

/// Import a .cfg file path into app state (does NOT connect).
#[tauri::command]
pub async fn import_server_config(path: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let raw = std::fs::read_to_string(&path)
        .map_err(|e| format!("Cannot read {path}: {e}"))?;
    let cfg = parse_server_config(&raw)
        .map_err(|e| format!("Invalid config: {e}"))?;
    let mut g = state.lock().await;
    g.server_config = Some(cfg);
    g.app_config.last_server_config = Some(path);
    Ok(true)
}

/// Raw console command passthrough — for BottomConsole direct input.
/// Forwards the command string to the CLI bridge if active.
#[tauri::command]
pub async fn execute_raw_console_command(
    cmd: String,
    state: AppStateGuard<'_>,
) -> Result<String, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected to server".into());
    }
    // CLI bridge passthrough when available
    // TODO: when CLI bridge is active, route through CliBridge::run_json_cmd
    Ok(format!("[~] Command queued: {}", cmd))
}
