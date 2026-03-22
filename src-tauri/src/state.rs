use std::collections::HashMap;
use tokio::sync::Mutex;

use crate::sliver::types::*;
use crate::config::AppConfig;

/// Central application state — wrapped in Arc<Mutex<AppState>> in main.rs
pub struct AppState {
    /// Path to the sliver-client binary
    pub sliver_client_path: String,

    /// Parsed server config (loaded from .cfg file)
    pub server_config: Option<SliverServerConfig>,

    /// Currently known sessions (polled every 5s)
    pub sessions: HashMap<String, Session>,

    /// Currently known beacons
    pub beacons: HashMap<String, Beacon>,

    /// gRPC connection state
    pub grpc_state: GrpcState,

    /// Application configuration
    pub app_config: AppConfig,
}

pub enum GrpcState {
    Disconnected,
    Connecting,
    Connected {
        host: String,
        port: u16,
        operator: String,
        /// The actual tonic channel — stored as opaque bytes since tonic::Channel
        /// isn't easily stored without generics. We reconstruct per-call.
        endpoint: String,
        /// PEM-encoded certificates from the .cfg file
        ca_cert_pem: Vec<u8>,
        client_cert_pem: Vec<u8>,
        client_key_pem: Vec<u8>,
    },
}

impl GrpcState {
    pub fn is_connected(&self) -> bool {
        matches!(self, GrpcState::Connected { .. })
    }

    pub fn endpoint_url(&self) -> Option<String> {
        match self {
            GrpcState::Connected { host, port, .. } => {
                Some(format!("https://{}:{}", host, port))
            }
            _ => None,
        }
    }
}

impl AppState {
    pub fn new() -> Self {
        let default_binary = if cfg!(windows) {
            "sliver-client.exe".to_string()
        } else {
            "/usr/local/bin/sliver-client".to_string()
        };

        Self {
            sliver_client_path: std::env::var("SLIVER_CLIENT_PATH")
                .unwrap_or(default_binary),
            server_config: None,
            sessions: HashMap::new(),
            beacons: HashMap::new(),
            grpc_state: GrpcState::Disconnected,
            app_config: AppConfig::load_or_default(),
        }
    }
}
