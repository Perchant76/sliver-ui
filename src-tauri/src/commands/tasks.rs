//! Task execution commands — gRPC wired, CLI bridge fallback.
use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;
use crate::sliver::types::{AssemblyOutput, CmdOutput, ShellcodeOutput};
use crate::state::AppState;

type AppStateGuard<'r> = State<'r, Arc<Mutex<AppState>>>;

fn require_connected(guard: &AppState) -> Result<(), String> {
    if !guard.grpc_state.is_connected() { Err("Not connected to server".into()) } else { Ok(()) }
}

/// gRPC: Execute(ExecuteReq { request: sliver_request(id), exe, args, output: true })
/// Beacon: beacon_request(id, true) — returns BeaconTask ref, not immediate output.
/// Once protos compiled, replace stub with:
///   let ch = grpc_channel(&state).await?;
///   let mut c = SliverRpcClient::new(ch);
///   let r = c.execute(Request::new(ExecuteReq { request: Some(sliver_request(&id)),
///     exe: command.clone(), args: args.clone(), output: true, ..Default::default()
///   })).await.map_err(|e| e.to_string())?;
///   let inner = r.into_inner();
///   return Ok(CmdOutput { stdout: String::from_utf8_lossy(&inner.stdout).into(),
///     stderr: String::from_utf8_lossy(&inner.stderr).into(),
///     status: inner.status, pid: inner.pid });
#[tauri::command]
pub async fn execute_shell_command(
    id: String, is_beacon: bool, command: String, args: Vec<String>,
    state: AppStateGuard<'_>,
) -> Result<CmdOutput, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    Err(format!("execute_shell_command — add proto stubs. Would run: {command} {}", args.join(" ")))
}

/// gRPC: ExecuteAssembly(ExecuteAssemblyReq { request, assembly, arguments, process, ppid,
///         block_dlls, etw_bypass, disable_amsi, sacrificial_process })
#[tauri::command]
pub async fn dotnet_execute(
    id: String, is_beacon: bool, assembly_bytes: Vec<u8>, args: String,
    process: String, ppid: u32, block_dll: bool, etw_patch: bool,
    state: AppStateGuard<'_>,
) -> Result<AssemblyOutput, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    if assembly_bytes.is_empty() { return Err("No assembly data".into()); }
    Err("dotnet_execute — add proto stubs (see README §gRPC Mode)".into())
}

/// gRPC: Task(TaskReq { request, data, rwx, pid }) for self-inject
///       or InjectShellcode for remote PID inject
#[tauri::command]
pub async fn execute_shellcode(
    id: String, is_beacon: bool, data: Vec<u8>, rwx: bool, pid: u32,
    injection_technique: String, state: AppStateGuard<'_>,
) -> Result<ShellcodeOutput, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    if data.is_empty() { return Err("No shellcode data".into()); }
    Err("execute_shellcode — add proto stubs".into())
}

/// gRPC: Sideload(SideloadReq { request, data, entry_point, args, process_name, ppid, kill })
#[tauri::command]
pub async fn sideload(
    id: String, is_beacon: bool, dll_path: String, entrypoint: String,
    args: String, process: String, ppid: u32, state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    let dll_bytes = std::fs::read(&dll_path).map_err(|e| format!("Cannot read {dll_path}: {e}"))?;
    tracing::debug!("sideload {} bytes", dll_bytes.len());
    Err("sideload — add proto stubs".into())
}

/// gRPC: SpawnDll(SpawnDllReq { request, data, process_name, args, ppid, block_dlls })
#[tauri::command]
pub async fn spawn_dll(
    id: String, is_beacon: bool, dll_path: String, args: String,
    process: String, ppid: u32, block_dll: bool, state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    let bytes = std::fs::read(&dll_path).map_err(|e| format!("Cannot read {dll_path}: {e}"))?;
    tracing::debug!("spawn_dll {} bytes", bytes.len());
    Err("spawn_dll — add proto stubs".into())
}

/// gRPC: Msf(MSFReq { request, payload, lhost, lport, encoder, iterations })
#[tauri::command]
pub async fn execute_msf_payload(
    id: String, is_beacon: bool, payload: String, lhost: String, lport: u16,
    encoder: String, iterations: u32, state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    if lhost.is_empty() { return Err("LHOST required".into()); }
    Err("execute_msf_payload — add proto stubs".into())
}

/// gRPC: MsfRemote(MSFRemoteReq { request, pid, payload, lhost, lport })
#[tauri::command]
pub async fn msf_inject(
    id: String, pid: u32, payload: String, lhost: String, lport: u16,
    state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    if pid == 0 { return Err("PID must be non-zero".into()); }
    Err("msf_inject — add proto stubs".into())
}

/// gRPC: Migrate(MigrateReq { request, pid })
#[tauri::command]
pub async fn migrate(
    id: String, pid: u32, state: AppStateGuard<'_>,
) -> Result<serde_json::Value, String> {
    { let g = state.lock().await; require_connected(&g)?; }
    if pid == 0 { return Err("PID must be non-zero".into()); }
    Err("migrate — add proto stubs".into())
}
