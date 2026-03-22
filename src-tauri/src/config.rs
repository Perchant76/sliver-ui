use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use anyhow::Result;
use tracing::warn;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub sliver_client_path: String,
    pub output_directory: String,
    pub poll_interval_secs: u64,
    pub terminal_font_size: u32,
    pub log_level: String,
    pub notifications: NotificationConfig,
    pub last_server_config: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationConfig {
    pub new_session: bool,
    pub session_lost: bool,
    pub beacon_task_complete: bool,
    pub canary_triggered: bool,
    pub new_operator: bool,
}

impl Default for AppConfig {
    fn default() -> Self {
        let home = dirs_next().unwrap_or_else(|| PathBuf::from("."));
        Self {
            sliver_client_path: if cfg!(windows) {
                "sliver-client.exe".to_string()
            } else {
                "/usr/local/bin/sliver-client".to_string()
            },
            output_directory: home
                .join("sliver-output")
                .to_string_lossy()
                .to_string(),
            poll_interval_secs: 5,
            terminal_font_size: 13,
            log_level: "info".to_string(),
            notifications: NotificationConfig {
                new_session: true,
                session_lost: true,
                beacon_task_complete: false,
                canary_triggered: true,
                new_operator: false,
            },
            last_server_config: None,
        }
    }
}

fn dirs_next() -> Option<PathBuf> {
    directories::UserDirs::new().map(|d| d.home_dir().to_path_buf())
}

fn config_path() -> PathBuf {
    directories::ProjectDirs::from("com", "perchant", "sliver-ui")
        .map(|p| p.config_dir().join("config.toml"))
        .unwrap_or_else(|| PathBuf::from("sliver-ui-config.toml"))
}

impl AppConfig {
    pub fn load_or_default() -> Self {
        let path = config_path();
        if path.exists() {
            match std::fs::read_to_string(&path) {
                Ok(s) => toml::from_str(&s).unwrap_or_else(|e| {
                    warn!("Failed to parse config: {e}, using defaults");
                    Self::default()
                }),
                Err(e) => {
                    warn!("Failed to read config file: {e}");
                    Self::default()
                }
            }
        } else {
            Self::default()
        }
    }

    pub fn save(&self) -> Result<()> {
        let path = config_path();
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let toml_str = toml::to_string_pretty(self)?;
        std::fs::write(&path, toml_str)?;
        Ok(())
    }
}
