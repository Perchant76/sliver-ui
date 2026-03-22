use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{EnvVar, RegistryValue};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: Screenshot(ScreenshotReq { request }) → base64 PNG
#[tauri::command]
pub async fn screenshotter(id: String, state: AppStateGuard<'_>) -> Result<String, String> {
    let g = state.lock().await; check(&g)?;
    Err("Screenshot requires proto stubs".into())
}

/// gRPC: StartKeylog(StartKeylogReq { request, pid }) → job id
#[tauri::command]
pub async fn keylogger_start(id: String, pid: u32, state: AppStateGuard<'_>) -> Result<u32, String> {
    let g = state.lock().await; check(&g)?;
    Ok(0)
}

/// gRPC: StopKeylog(StopKeylogReq { request, job_id }) → keystrokes dump
#[tauri::command]
pub async fn keylogger_stop(id: String, job_id: u32, state: AppStateGuard<'_>) -> Result<String, String> {
    let g = state.lock().await; check(&g)?;
    Ok(String::new())
}

/// gRPC: ClipboardFetch(ClipboardFetchReq { request }) → string
#[tauri::command]
pub async fn clipboard_get(id: String, state: AppStateGuard<'_>) -> Result<String, String> {
    let g = state.lock().await; check(&g)?;
    Ok(String::new())
}

/// gRPC: ClipboardStore(ClipboardStoreReq { request, data })
#[tauri::command]
pub async fn clipboard_set(id: String, text: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: EnvInfo(EnvInfoReq { request })
#[tauri::command]
pub async fn environment_get(id: String, name: String, state: AppStateGuard<'_>) -> Result<Vec<EnvVar>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: SetEnv(SetEnvReq { request, variable { key, value } })
#[tauri::command]
pub async fn environment_set(id: String, name: String, value: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: RegistryRead(RegistryReadReq { request, hive, path, key, hostname })
#[tauri::command]
pub async fn registry_read(
    id: String, hive: String, path: String, key: String,
    state: AppStateGuard<'_>,
) -> Result<RegistryValue, String> {
    let g = state.lock().await; check(&g)?;
    Ok(RegistryValue { value: String::new(), r#type: String::new(), int_value: 0, byte_value: vec![], string_value: String::new() })
}

/// gRPC: RegistryWrite(RegistryWriteReq { request, hive, path, key, string_value, byte_value, dword_value, type })
#[tauri::command]
pub async fn registry_write(
    id: String, hive: String, path: String, key: String,
    string_value: String, byte_value: Vec<u8>, dword_value: u32, reg_type: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}

/// gRPC: RegistryListSubKeys(RegistrySubKeyListReq { request, hive, path, hostname })
#[tauri::command]
pub async fn registry_list_subkeys(
    id: String, hive: String, path: String, key: String,
    state: AppStateGuard<'_>,
) -> Result<Vec<String>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}
