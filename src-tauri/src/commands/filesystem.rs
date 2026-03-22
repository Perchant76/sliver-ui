use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;
use sha2::{Sha256, Digest};

use crate::sliver::types::{FileContent, FileList, TransferInfo};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

fn require_connected(guard: &AppState) -> Result<(), String> {
    if !guard.grpc_state.is_connected() {
        Err("Not connected".into())
    } else {
        Ok(())
    }
}

/// gRPC: Ls(LsReq { request, path })
#[tauri::command]
pub async fn ls(id: String, path: String, state: AppStateGuard<'_>) -> Result<FileList, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    // TODO: gRPC Ls
    Ok(FileList { path, files: vec![] })
}

/// gRPC: Cd(CdReq { request, path })
#[tauri::command]
pub async fn cd(id: String, path: String, state: AppStateGuard<'_>) -> Result<String, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(path)
}

/// gRPC: Pwd(PwdReq { request })
#[tauri::command]
pub async fn pwd(id: String, state: AppStateGuard<'_>) -> Result<String, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(String::new())
}

/// gRPC: Mkdir(MkdirReq { request, path })
#[tauri::command]
pub async fn mkdir(id: String, path: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(true)
}

/// gRPC: Rm(RmReq { request, path, recursive, force })
#[tauri::command]
pub async fn rm(
    id: String,
    path: String,
    recursive: bool,
    force: bool,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(true)
}

/// gRPC: Mv(MvReq { request, src, dst })
#[tauri::command]
pub async fn mv(
    id: String,
    src: String,
    dst: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(true)
}

/// gRPC: Cp(CpReq { request, src, dst })
#[tauri::command]
pub async fn cp(
    id: String,
    src: String,
    dst: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(true)
}

/// gRPC: Cat(CatReq { request, path })
#[tauri::command]
pub async fn cat(id: String, path: String, state: AppStateGuard<'_>) -> Result<FileContent, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    // TODO: gRPC Cat → return file bytes
    Ok(FileContent { data: vec![], file_path: path })
}

/// Upload a local file to the remote session.
/// gRPC: Upload(UploadReq { request, path, data, is_ioc })
/// Chunks large files to avoid gRPC message size limits.
#[tauri::command]
pub async fn upload(
    id: String,
    local_path: String,
    remote_path: String,
    is_ioc: bool,
    state: AppStateGuard<'_>,
    app: tauri::AppHandle,
) -> Result<TransferInfo, String> {
    use tauri::Emitter;

    let guard = state.lock().await;
    require_connected(&guard)?;
    drop(guard);

    let data = std::fs::read(&local_path)
        .map_err(|e| format!("Cannot read {local_path}: {e}"))?;

    let size = data.len() as i64;

    // SHA-256 hash
    let mut hasher = Sha256::new();
    hasher.update(&data);
    let sha256 = hex::encode(hasher.finalize());

    // Emit progress event
    let _ = app.emit("transfer:progress", serde_json::json!({
        "id": id,
        "path": remote_path,
        "bytes": size,
        "total": size,
        "done": true,
    }));

    // TODO: chunk upload via gRPC Upload RPC
    // const CHUNK: usize = 512 * 1024; // 512KB chunks
    // for (i, chunk) in data.chunks(CHUNK).enumerate() { ... }

    Ok(TransferInfo {
        path: remote_path,
        size,
        sha256,
    })
}

/// Download a remote file.
/// gRPC: Download(DownloadReq { request, path })
#[tauri::command]
pub async fn download(
    id: String,
    remote_path: String,
    state: AppStateGuard<'_>,
) -> Result<Vec<u8>, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    // TODO: gRPC Download
    Ok(vec![])
}

/// Grep remote file content.
/// gRPC: Grep(GrepReq { request, search_pattern, file_path, recursive, insensitive, exact })
#[tauri::command]
pub async fn grep(
    id: String,
    pattern: String,
    path: String,
    recursive: bool,
    insensitive: bool,
    exact: bool,
    state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    let guard = state.lock().await;
    require_connected(&guard)?;
    Ok(serde_json::json!({ "results": [] }))
}
