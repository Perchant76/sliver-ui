#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Arc;
use tauri::Manager;
use tokio::sync::Mutex;
use tracing::info;

mod commands;
mod config;
mod sliver;
mod state;

use state::AppState;

#[tokio::main]
async fn main() {
    // Init tracing
    tracing_subscriber::fmt()
        .with_env_filter(
            std::env::var("RUST_LOG")
                .unwrap_or_else(|_| "sliver_ui=debug,tauri=info".to_string()),
        )
        .init();

    info!("Starting Sliver UI");

    let app_state = Arc::new(Mutex::new(AppState::new()));

    tauri::Builder::default()
        // ── Plugins ───────────────────────────────────────────────
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_process::init())
        // ── App state ─────────────────────────────────────────────
        .manage(app_state)
        // ── Commands ──────────────────────────────────────────────
        .invoke_handler(tauri::generate_handler![
            // Connection
            commands::connection::connect_to_server,
            commands::connection::disconnect_from_server,
            commands::connection::get_server_info,
            commands::connection::get_operator_list,
            commands::connection::get_connection_status,
            // Sessions
            commands::sessions::list_sessions,
            commands::sessions::get_session,
            commands::sessions::kill_session,
            commands::sessions::rename_session,
            commands::sessions::session_info,
            commands::sessions::session_screenshot,
            // Beacons
            commands::beacons::list_beacons,
            commands::beacons::get_beacon,
            commands::beacons::kill_beacon,
            commands::beacons::rename_beacon,
            commands::beacons::list_beacon_tasks,
            commands::beacons::get_beacon_task_result,
            // Generate
            commands::generate::generate_implant,
            commands::generate::regenerate_implant,
            commands::generate::list_implant_builds,
            commands::generate::delete_implant_build,
            commands::generate::get_implant_build,
            commands::generate::list_canary_domains,
            commands::generate::check_canary_domains,
            // Listeners
            commands::listeners::start_mtls_listener,
            commands::listeners::start_wg_listener,
            commands::listeners::start_http_listener,
            commands::listeners::start_dns_listener,
            commands::listeners::start_tcp_stager_listener,
            commands::listeners::list_jobs,
            commands::listeners::kill_job,
            // Tasks (exec on session/beacon)
            commands::tasks::execute_shell_command,
            commands::tasks::dotnet_execute,
            commands::tasks::execute_shellcode,
            commands::tasks::sideload,
            commands::tasks::spawn_dll,
            commands::tasks::execute_msf_payload,
            commands::tasks::msf_inject,
            commands::tasks::migrate,
            // Filesystem
            commands::filesystem::ls,
            commands::filesystem::cd,
            commands::filesystem::pwd,
            commands::filesystem::mkdir,
            commands::filesystem::rm,
            commands::filesystem::mv,
            commands::filesystem::cp,
            commands::filesystem::cat,
            commands::filesystem::upload,
            commands::filesystem::download,
            commands::filesystem::grep,
            // Process
            commands::process::ps,
            commands::process::kill_process,
            commands::process::procdump,
            // Network
            commands::network::netstat,
            commands::network::port_forward_add,
            commands::network::port_forward_rm,
            commands::network::list_port_forwards,
            commands::network::socks5_start,
            commands::network::socks5_stop,
            commands::network::list_socks5,
            // Privilege escalation
            commands::privesc::get_privs,
            commands::privesc::make_token,
            commands::privesc::steal_token,
            commands::privesc::revoke_token,
            commands::privesc::get_system,
            commands::privesc::run_as,
            commands::privesc::impersonate,
            commands::privesc::rev2self,
            // Post-exploitation
            commands::post::screenshotter,
            commands::post::keylogger_start,
            commands::post::keylogger_stop,
            commands::post::clipboard_get,
            commands::post::clipboard_set,
            commands::post::environment_get,
            commands::post::environment_set,
            commands::post::registry_read,
            commands::post::registry_write,
            commands::post::registry_list_subkeys,
            // Recon
            commands::recon::ifconfig,
            commands::recon::whoami,
            commands::recon::ps_enriched,
            // Loot
            commands::loot::list_loot,
            commands::loot::add_loot,
            commands::loot::get_loot,
            commands::loot::delete_loot,
            commands::loot::all_creds,
            // Websites
            commands::websites::list_websites,
            commands::websites::get_website,
            commands::websites::add_website_content,
            commands::websites::remove_website_content,
            commands::websites::delete_website,
            // Armory
            commands::armory::armory_search,
            commands::armory::armory_list,
            commands::armory::armory_install,
            commands::armory::armory_update,
            // Operators
            commands::operators::list_operators,
            commands::operators::new_operator_config,
            commands::operators::kick_operator,
            // Settings
            commands::settings::get_config,
            commands::settings::save_config,
            commands::settings::import_server_config,
            commands::settings::execute_raw_console_command,
        ])
        .setup(|app| {
            let app_handle = app.handle().clone();

            // Spawn background polling task
            tokio::spawn(async move {
                sliver::polling::start_polling_loop(app_handle).await;
            });

            info!("Sliver UI setup complete");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Sliver UI");
}
