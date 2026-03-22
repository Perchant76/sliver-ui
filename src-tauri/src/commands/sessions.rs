use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{Session, SysInfo};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

/// List all active sessions.
/// gRPC: SliverRpcClient::get_sessions(Empty {})
#[tauri::command]
pub async fn list_sessions(state: AppStateGuard<'_>) -> Result<Vec<Session>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected to server".into());
    }
    // Return cached sessions (kept fresh by polling loop)
    Ok(guard.sessions.values().cloned().collect())
}

/// Get a single session by ID.
/// gRPC: implicit — filter from GetSessions response
#[tauri::command]
pub async fn get_session(id: String, state: AppStateGuard<'_>) -> Result<Session, String> {
    let guard = state.lock().await;
    guard
        .sessions
        .get(&id)
        .cloned()
        .ok_or_else(|| format!("Session {id} not found"))
}

/// Kill a session.
/// gRPC: KillSession(KillSessionReq { session_id, force })
#[tauri::command]
pub async fn kill_session(
    id: String,
    force: bool,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC call
    // let mut client = SliverRpcClient::new(channel);
    // client.kill_session(KillSessionReq { session_id: id, force }).await?;
    drop(guard);
    Ok(true)
}

/// Rename a session.
/// gRPC: UpdateSession(UpdateSessionReq { session_id, name })
#[tauri::command]
pub async fn rename_session(
    id: String,
    name: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let mut guard = state.lock().await;
    if let Some(session) = guard.sessions.get_mut(&id) {
        session.name = name;
    }
    Ok(true)
}

/// Get detailed system info for a session.
/// gRPC: GetSystemStats or equivalent
#[tauri::command]
pub async fn session_info(id: String, state: AppStateGuard<'_>) -> Result<SysInfo, String> {
    let guard = state.lock().await;
    let session = guard
        .sessions
        .get(&id)
        .ok_or_else(|| format!("Session {id} not found"))?;

    Ok(SysInfo {
        version: session.version.clone(),
        hostname: session.hostname.clone(),
        username: session.username.clone(),
        uid: session.uid.clone(),
        gid: session.gid.clone(),
        os: session.os.clone(),
        arch: session.arch.clone(),
        pid: session.pid,
        go_version: "".into(),
        locale: session.locale.clone(),
    })
}

/// Take a screenshot.
/// gRPC: Screenshot(ScreenshotReq { session_id })
/// Returns base64-encoded PNG.
#[tauri::command]
pub async fn session_screenshot(id: String, state: AppStateGuard<'_>) -> Result<String, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC call, base64-encode response bytes
    Err("Screenshot requires gRPC proto compilation".into())
}
