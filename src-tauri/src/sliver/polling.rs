use std::sync::Arc;
use tokio::sync::Mutex;
use tokio::time::{sleep, Duration};
use tauri::{AppHandle, Emitter, Manager};
use tracing::{debug, error};

use crate::state::AppState;
use crate::sliver::types::{Session, Beacon};

/// Emitted to frontend when session list changes
#[derive(Clone, serde::Serialize)]
struct SessionsUpdatedPayload {
    sessions: Vec<Session>,
    new_ids: Vec<String>,
    dead_ids: Vec<String>,
}

/// Emitted to frontend when beacon list changes
#[derive(Clone, serde::Serialize)]
struct BeaconsUpdatedPayload {
    beacons: Vec<Beacon>,
    new_ids: Vec<String>,
}

/// Emitted when any single session dies
#[derive(Clone, serde::Serialize)]
struct SessionDeadPayload {
    id: String,
    name: String,
}

/// Emitted when a new session arrives
#[derive(Clone, serde::Serialize)]
struct NewSessionPayload {
    id: String,
    name: String,
    hostname: String,
    os: String,
}

pub async fn start_polling_loop(app: AppHandle) {
    loop {
        // Read poll interval from config
        let interval = {
            let state = app.state::<Arc<Mutex<AppState>>>();
            let guard = state.lock().await;
            guard.app_config.poll_interval_secs
        };

        sleep(Duration::from_secs(interval)).await;

        // Only poll if connected
        let is_connected = {
            let state = app.state::<Arc<Mutex<AppState>>>();
            let guard = state.lock().await;
            guard.grpc_state.is_connected()
        };

        if !is_connected {
            continue;
        }

        // Poll sessions
        if let Err(e) = poll_sessions(&app).await {
            error!("Session poll error: {e}");
        }

        // Poll beacons
        if let Err(e) = poll_beacons(&app).await {
            error!("Beacon poll error: {e}");
        }
    }
}

async fn poll_sessions(app: &AppHandle) -> anyhow::Result<()> {
    // Build gRPC request
    let (endpoint, ca_pem, cert_pem, key_pem) = {
        let state = app.state::<Arc<Mutex<AppState>>>();
        let guard = state.lock().await;
        match &guard.grpc_state {
            crate::state::GrpcState::Connected { endpoint, ca_cert_pem, client_cert_pem, client_key_pem, .. } => (
                endpoint.clone(),
                ca_cert_pem.clone(),
                client_cert_pem.clone(),
                client_key_pem.clone(),
            ),
            _ => return Ok(()),
        }
    };

    // Call gRPC GetSessions (via generated stub or CLI bridge)
    let new_sessions = fetch_sessions_grpc(&endpoint, &ca_pem, &cert_pem, &key_pem).await?;

    // Diff against previous
    let (new_ids, dead_ids) = {
        let state = app.state::<Arc<Mutex<AppState>>>();
        let mut guard = state.lock().await;

        let prev_ids: std::collections::HashSet<String> = guard.sessions.keys().cloned().collect();
        let curr_ids: std::collections::HashSet<String> = new_sessions.iter().map(|s| s.id.clone()).collect();

        let new_ids: Vec<String> = curr_ids.difference(&prev_ids).cloned().collect();
        let dead_ids: Vec<String> = prev_ids.difference(&curr_ids).cloned().collect();

        // Update stored sessions
        guard.sessions = new_sessions.iter().map(|s| (s.id.clone(), s.clone())).collect();

        (new_ids, dead_ids)
    };

    // Emit update event
    let _ = app.emit("sessions:updated", SessionsUpdatedPayload {
        sessions: new_sessions.clone(),
        new_ids: new_ids.clone(),
        dead_ids: dead_ids.clone(),
    });

    // Emit individual events for new sessions (triggers OS notification in frontend)
    for id in &new_ids {
        if let Some(session) = new_sessions.iter().find(|s| &s.id == id) {
            let _ = app.emit("session:new", NewSessionPayload {
                id: session.id.clone(),
                name: session.name.clone(),
                hostname: session.hostname.clone(),
                os: session.os.clone(),
            });
        }
    }

    for id in &dead_ids {
        let _ = app.emit("session:dead", SessionDeadPayload {
            id: id.clone(),
            name: id.clone(),
        });
    }

    debug!("Polled sessions: {} total, {} new, {} dead",
        new_sessions.len(), new_ids.len(), dead_ids.len());

    Ok(())
}

async fn poll_beacons(app: &AppHandle) -> anyhow::Result<()> {
    let (endpoint, ca_pem, cert_pem, key_pem) = {
        let state = app.state::<Arc<Mutex<AppState>>>();
        let guard = state.lock().await;
        match &guard.grpc_state {
            crate::state::GrpcState::Connected { endpoint, ca_cert_pem, client_cert_pem, client_key_pem, .. } => (
                endpoint.clone(),
                ca_cert_pem.clone(),
                client_cert_pem.clone(),
                client_key_pem.clone(),
            ),
            _ => return Ok(()),
        }
    };

    let new_beacons = fetch_beacons_grpc(&endpoint, &ca_pem, &cert_pem, &key_pem).await?;

    let new_ids = {
        let state = app.state::<Arc<Mutex<AppState>>>();
        let mut guard = state.lock().await;
        let prev_ids: std::collections::HashSet<String> = guard.beacons.keys().cloned().collect();
        let curr_ids: std::collections::HashSet<String> = new_beacons.iter().map(|b| b.id.clone()).collect();
        let new_ids: Vec<String> = curr_ids.difference(&prev_ids).cloned().collect();
        guard.beacons = new_beacons.iter().map(|b| (b.id.clone(), b.clone())).collect();
        new_ids
    };

    let _ = app.emit("beacons:updated", BeaconsUpdatedPayload {
        beacons: new_beacons,
        new_ids,
    });

    Ok(())
}

// ─── gRPC fetch helpers ───────────────────────────────────────────────────
// These functions build a tonic channel per-call (channels are cheap to clone).
// When proto stubs are compiled (build.rs), replace the stub bodies below with
// real generated client calls:
//
//   use crate::sliver::generated::rpcpb::sliver_rpc_client::SliverRpcClient;
//   let mut client = SliverRpcClient::new(channel);
//   let resp = client.get_sessions(tonic::Request::new(commonpb::Empty {})).await?;

async fn fetch_sessions_grpc(
    endpoint: &str,
    ca_pem: &[u8],
    cert_pem: &[u8],
    key_pem: &[u8],
) -> anyhow::Result<Vec<Session>> {
    use tonic::transport::{Certificate, ClientTlsConfig, Identity};

    let channel = tonic::transport::Endpoint::new(endpoint.to_string())?
        .tls_config(
            ClientTlsConfig::new()
                .ca_certificate(Certificate::from_pem(ca_pem))
                .identity(Identity::from_pem(cert_pem, key_pem)),
        )?
        .connect()
        .await?;

    // ── Replace this block with generated stub call once protos are compiled ──
    // use crate::sliver::generated::rpcpb::sliver_rpc_client::SliverRpcClient;
    // use crate::sliver::generated::commonpb::Empty;
    // let mut client = SliverRpcClient::new(channel);
    // let response = client.get_sessions(tonic::Request::new(Empty {})).await?;
    // let sessions = response.into_inner().sessions.into_iter().map(session_from_proto).collect();
    // return Ok(sessions);

    // Stub — returns empty until protos compiled
    let _ = channel;
    Ok(vec![])
}

async fn fetch_beacons_grpc(
    endpoint: &str,
    ca_pem: &[u8],
    cert_pem: &[u8],
    key_pem: &[u8],
) -> anyhow::Result<Vec<Beacon>> {
    // Same pattern as fetch_sessions_grpc
    Ok(vec![])
}
