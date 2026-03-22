use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// ─── Server ───────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SliverServerConfig {
    pub operator: String,
    pub lhost: String,
    pub lport: u16,
    pub token: String,
    pub ca_certificate: String,
    pub certificate: String,
    pub private_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerInfo {
    pub version: String,
    pub commit: String,
    pub dirty: bool,
    pub compiled_at: String,
    pub os: String,
    pub arch: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Operator {
    pub name: String,
    pub online: bool,
}

// ─── Sessions ─────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Session {
    pub id: String,
    pub name: String,
    pub hostname: String,
    pub username: String,
    pub uid: String,
    pub gid: String,
    pub os: String,
    pub arch: String,
    pub transport: String,
    pub remote_address: String,
    pub pid: i32,
    pub filename: String,
    pub last_checkin: String,
    pub active_c2: String,
    pub version: String,
    pub evasion_techniques: Vec<String>,
    pub reconnect_interval: i64,
    pub proxy_url: String,
    pub burned: bool,
    pub extensions: Vec<String>,
    pub config_id: String,
    pub locale: String,
    pub first_contact: String,
    pub is_dead: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SysInfo {
    pub version: String,
    pub hostname: String,
    pub username: String,
    pub uid: String,
    pub gid: String,
    pub os: String,
    pub arch: String,
    pub pid: i32,
    pub go_version: String,
    pub locale: String,
}

// ─── Beacons ──────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Beacon {
    pub id: String,
    pub name: String,
    pub hostname: String,
    pub username: String,
    pub uid: String,
    pub gid: String,
    pub os: String,
    pub arch: String,
    pub transport: String,
    pub remote_address: String,
    pub pid: i32,
    pub filename: String,
    pub last_checkin: String,
    pub next_checkin: String,
    pub active_c2: String,
    pub version: String,
    pub reconnect_interval: i64,
    pub interval: i64,
    pub jitter: i64,
    pub tasks_count: i32,
    pub tasks_count_completed: i32,
    pub locale: String,
    pub first_contact: String,
    pub is_dead: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BeaconTask {
    pub id: String,
    pub beacon_id: String,
    pub created_at: String,
    pub sent_at: String,
    pub completed_at: String,
    pub request_name: String,
    pub envelope_id: i64,
    pub description: String,
    pub state: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskResult {
    pub id: String,
    pub output: String,
    pub err: String,
}

// ─── Implant Generation ───────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImplantConfig {
    pub name: String,
    pub os: String,
    pub arch: String,
    pub format: String, // exe, shared-lib, shellcode, service
    pub is_beacon: bool,
    pub beacon_interval: i64,
    pub beacon_jitter: i64,
    pub debug: bool,
    pub evasion: bool,
    pub obfuscate: bool,
    pub garble: bool,
    pub skip_symbols: bool,
    pub reconnect_interval: i64,
    pub max_errors: i32,
    pub timeout: i64,
    pub c2_profiles: Vec<C2Profile>,
    pub canary_domains: Vec<String>,
    pub connection_strategy: String,
    pub traffic_encoders: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct C2Profile {
    pub r#type: String, // mtls, wg, http, dns
    pub url: String,
    pub priority: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneratedImplant {
    pub name: String,
    pub file_id: String,
    pub file_name: String,
    pub size: i64,
    pub md5: String,
    pub sha256: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImplantBuild {
    pub name: String,
    pub os: String,
    pub arch: String,
    pub format: String,
    pub debug: bool,
    pub obfuscated: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CanaryDomain {
    pub domain: String,
    pub implant_name: String,
    pub triggered: bool,
    pub first_triggered_at: String,
    pub latest_triggered_at: String,
}

// ─── Listeners / Jobs ─────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Job {
    pub id: u32,
    pub name: String,
    pub description: String,
    pub protocol: String,
    pub port: u16,
    pub domains: Vec<String>,
    pub profile_name: String,
}

// ─── Task execution results ───────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CmdOutput {
    pub stdout: String,
    pub stderr: String,
    pub status: i32,
    pub pid: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssemblyOutput {
    pub output: String,
    pub err: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShellcodeOutput {
    pub output: String,
    pub err: String,
}

// ─── Filesystem ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileList {
    pub path: String,
    pub files: Vec<FileInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileInfo {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: i64,
    pub mode_string: String,
    pub modified_time: i64,
    pub sys_uid: String,
    pub sys_gid: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileContent {
    pub data: Vec<u8>,
    pub file_path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TransferInfo {
    pub path: String,
    pub size: i64,
    pub sha256: String,
}

// ─── Processes ────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessInfo {
    pub pid: i32,
    pub ppid: i32,
    pub executable: String,
    pub owner: String,
    pub arch: String,
    pub cmd_line: Vec<String>,
    pub is_canary: bool,
    pub session_id: i32,
    pub mem_usage: i64,
}

// ─── Network ──────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SockTabEntry {
    pub local_addr: String,
    pub remote_addr: String,
    pub state: String,
    pub uid: u32,
    pub process: Option<ProcessInfo>,
    pub protocol: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Tunnel {
    pub id: u64,
    pub session_id: String,
    pub local_addr: String,
    pub remote_addr: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Socks5Proxy {
    pub id: u64,
    pub session_id: String,
    pub host: String,
    pub port: u32,
    pub username: String,
    pub password: String,
}

// ─── Privilege / Token ────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrivInfo {
    pub privileges: Vec<PrivilegeEntry>,
    pub process_integrity: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrivilegeEntry {
    pub name: String,
    pub description: String,
    pub enabled: bool,
    pub enabled_by_default: bool,
    pub removed: bool,
    pub used_for_access: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Token {
    pub token_id: u64,
    pub username: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunAsOutput {
    pub stdout: String,
    pub stderr: String,
}

// ─── Post-exploitation ────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EnvVar {
    pub key: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RegistryValue {
    pub value: String,
    pub r#type: String,
    pub int_value: u64,
    pub byte_value: Vec<u8>,
    pub string_value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NetInterface {
    pub name: String,
    pub mac: String,
    pub i_ps: Vec<String>,
}

// ─── Loot ─────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LootEntry {
    pub id: String,
    pub name: String,
    pub file_type: String,    // text, binary
    pub credential_type: String, // user_password, api_key, certificate, other
    pub origin_name: String,
    pub file: Option<FileContent>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Credential {
    pub id: String,
    pub username: String,
    pub plaintext: String,
    pub hash: String,
    pub hash_type: i32,
    pub is_cracked: bool,
    pub origin: String,
}

// ─── Websites ─────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Website {
    pub name: String,
    pub contents: HashMap<String, WebContent>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WebContent {
    pub path: String,
    pub content_type: String,
    pub size: i64,
}

// ─── Armory ───────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArmoryPackage {
    pub name: String,
    pub command_name: String,
    pub version: String,
    pub is_alias: bool,
    pub armory_pk: String,
    pub bundle_name: String,
    pub help: String,
}

// ─── Connection status ────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionStatus {
    pub connected: bool,
    pub host: Option<String>,
    pub port: Option<u16>,
    pub operator: Option<String>,
    pub version: Option<String>,
}
