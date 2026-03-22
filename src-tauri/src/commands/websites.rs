use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::Website;
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;
fn check(g: &AppState) -> Result<(), String> {
    if !g.grpc_state.is_connected() { Err("Not connected".into()) } else { Ok(()) }
}

/// gRPC: Websites(Empty {})
#[tauri::command]
pub async fn list_websites(state: AppStateGuard<'_>) -> Result<Vec<Website>, String> {
    let g = state.lock().await; check(&g)?;
    Ok(vec![])
}

/// gRPC: Website(WebsiteReq { name })
#[tauri::command]
pub async fn get_website(name: String, state: AppStateGuard<'_>) -> Result<Website, String> {
    let g = state.lock().await; check(&g)?;
    Err(format!("Website {name} not found"))
}

/// gRPC: WebsiteAddContent(WebsiteAddContentReq { name, contents })
#[tauri::command]
pub async fn add_website_content(
    name: String, web_path: String, local_path: String, content_type: String,
    state: AppStateGuard<'_>,
) -> Result<Website, String> {
    let g = state.lock().await; check(&g)?;
    Ok(Website { name, contents: std::collections::HashMap::new() })
}

/// gRPC: WebsiteRemoveContent(WebsiteRemoveContentReq { name, paths })
#[tauri::command]
pub async fn remove_website_content(
    name: String, web_path: String,
    state: AppStateGuard<'_>,
) -> Result<Website, String> {
    let g = state.lock().await; check(&g)?;
    Ok(Website { name, contents: std::collections::HashMap::new() })
}

/// gRPC: WebsiteRemove(WebsiteReq { name })
#[tauri::command]
pub async fn delete_website(name: String, state: AppStateGuard<'_>) -> Result<bool, String> {
    let g = state.lock().await; check(&g)?;
    Ok(true)
}
