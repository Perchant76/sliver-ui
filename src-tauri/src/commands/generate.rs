use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

use crate::sliver::types::{
    CanaryDomain, GeneratedImplant, ImplantBuild, ImplantConfig,
};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

/// Generate a new implant.
/// gRPC: GenerateImplant(ImplantConfig) — long-running, may take 30-90s
/// The response contains the compiled binary bytes.
#[tauri::command]
pub async fn generate_implant(
    config: ImplantConfig,
    state: AppStateGuard<'_>,
    app: tauri::AppHandle,
) -> Result<GeneratedImplant, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected to server".into());
    }

    // Emit progress event so frontend can show spinner
    let _ = tauri::Emitter::emit(&app, "generate:progress", "Compiling implant...");

    // TODO: build protobuf ImplantConfig and call:
    //   SliverRpcClient::generate(req).await
    // The response body contains the raw ELF/PE/shellcode bytes.
    // Save to output directory and return metadata.

    let output_dir = guard.app_config.output_directory.clone();
    drop(guard);

    // Placeholder until proto stubs compiled
    Err("Implant generation requires gRPC proto compilation. \
         Place Sliver .proto files in src-tauri/proto/ and rebuild.".to_string())
}

/// Regenerate an implant from its saved config.
/// gRPC: Regenerate(RegenerateReq { implant_name })
#[tauri::command]
pub async fn regenerate_implant(
    name: String,
    state: AppStateGuard<'_>,
) -> Result<GeneratedImplant, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Err(format!("Regenerate {name}: requires proto stubs"))
}

/// gRPC: ImplantBuilds(Empty {})
#[tauri::command]
pub async fn list_implant_builds(
    state: AppStateGuard<'_>,
) -> Result<Vec<ImplantBuild>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    // TODO: gRPC ImplantBuilds
    Ok(vec![])
}

/// gRPC: DeleteImplantBuild(DeleteReq { name })
#[tauri::command]
pub async fn delete_implant_build(
    name: String,
    state: AppStateGuard<'_>,
) -> Result<bool, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(true)
}

/// Download a built implant as bytes.
/// gRPC: ImplantBuilds → filter by name → return file bytes
#[tauri::command]
pub async fn get_implant_build(
    name: String,
    state: AppStateGuard<'_>,
) -> Result<Vec<u8>, String> {
    Err(format!("Download {name}: requires proto stubs"))
}

/// gRPC: Canaries(Empty {})
#[tauri::command]
pub async fn list_canary_domains(
    state: AppStateGuard<'_>,
) -> Result<Vec<CanaryDomain>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(vec![])
}

/// Check all canary domains for DNS-based IOC triggers.
/// gRPC: CheckCanaries(Empty {})
#[tauri::command]
pub async fn check_canary_domains(
    state: AppStateGuard<'_>,
) -> Result<Vec<CanaryDomain>, String> {
    let guard = state.lock().await;
    if !guard.grpc_state.is_connected() {
        return Err("Not connected".into());
    }
    Ok(vec![])
}
