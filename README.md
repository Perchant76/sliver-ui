# Sliver UI

A full-featured Tauri v2 desktop GUI for the [BishopFox Sliver C2 framework](https://github.com/BishopFoxSecurity/sliver).

> **Made with ❤️ by Perchant**

---

## Architecture

```
sliver-ui/
├── src-tauri/               ← Rust backend (Tauri v2)
│   ├── Cargo.toml
│   ├── build.rs             ← Proto compilation (optional)
│   └── src/
│       ├── main.rs          ← App entry, command registration
│       ├── state.rs         ← AppState (sessions, beacons, gRPC state)
│       ├── config.rs        ← AppConfig load/save (TOML)
│       ├── commands/        ← All Tauri invoke handlers
│       │   ├── connection.rs
│       │   ├── sessions.rs
│       │   ├── beacons.rs
│       │   ├── generate.rs
│       │   ├── listeners.rs
│       │   ├── tasks.rs
│       │   ├── filesystem.rs
│       │   ├── process.rs
│       │   ├── network.rs
│       │   ├── privesc.rs
│       │   ├── post.rs
│       │   ├── recon.rs
│       │   ├── loot.rs
│       │   ├── websites.rs
│       │   ├── armory.rs
│       │   ├── operators.rs
│       │   └── settings.rs
│       └── sliver/
│           ├── mod.rs
│           ├── client.rs    ← gRPC channel builder + CLI bridge
│           ├── polling.rs   ← Background session/beacon poller
│           └── types.rs     ← Rust structs mirroring Sliver protobufs
└── src/                     ← React/TypeScript frontend
    ├── main.tsx
    ├── App.tsx
    ├── store/               ← Zustand stores
    ├── hooks/               ← useSliverEvents, useSession, useBeacon
    ├── components/
    │   ├── layout/          ← TitleBar, Sidebar, BottomConsole
    │   ├── sessions/        ← SessionTable (TanStack), SessionDetail
    │   └── common/          ← Terminal (xterm.js), StatusDot, UI primitives
    └── pages/               ← Sessions, Beacons, Generate, Listeners,
                                Loot, Websites, Armory, Operators, Settings
```

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Rust | ≥ 1.77  | `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \| sh` |
| Node.js | ≥ 18 | https://nodejs.org |
| Tauri CLI v2 | latest | `cargo install tauri-cli --version "^2"` |
| Linux deps | — | `sudo apt install libwebkit2gtk-4.1-dev build-essential libssl-dev libayatana-appindicator3-dev librsvg2-dev` |
| Sliver | ≥ 1.5 | https://github.com/BishopFoxSecurity/sliver/releases |

---

## Quick Start

```bash
# 1. Clone / extract project
cd sliver-ui

# 2. Install JS dependencies
npm install

# 3. Development mode (hot-reload)
npm run tauri dev

# 4. Production build
npm run tauri build
```

---

## gRPC Mode (Full Functionality)

Sliver communicates over mTLS gRPC on port **31337**. To enable the full gRPC
client (instead of CLI bridge fallback), compile the Sliver protobuf definitions:

```bash
# Clone Sliver proto files
mkdir -p src-tauri/proto
cd src-tauri/proto
git clone --depth=1 https://github.com/BishopFoxSecurity/sliver.git /tmp/sliver
cp -r /tmp/sliver/protobuf/commonpb  ./
cp -r /tmp/sliver/protobuf/sliverpb  ./
cp -r /tmp/sliver/protobuf/clientpb  ./
cp -r /tmp/sliver/protobuf/rpcpb     ./

# Install protoc
# Ubuntu:  sudo apt install protobuf-compiler
# macOS:   brew install protobuf

# Build — build.rs detects the proto files and runs tonic-build
cd ../..
cargo build
```

Once protos are compiled, replace the stub bodies in each command handler with
the generated `SliverRpcClient` calls. Each stub includes a comment showing the
exact RPC name, e.g.:

```rust
// gRPC: SliverRpcClient::get_sessions(Empty {})
// Replace the Ok(vec![]) stub with:
use crate::sliver::generated::rpcpb::sliver_rpc_client::SliverRpcClient;
use crate::sliver::generated::commonpb::Empty;
let mut client = SliverRpcClient::new(channel.clone());
let resp = client.get_sessions(tonic::Request::new(Empty {})).await
    .map_err(|e| e.to_string())?;
Ok(resp.into_inner().sessions.into_iter().map(session_from_proto).collect())
```

---

## CLI Bridge Mode (Zero Config)

Without proto files, the app automatically falls back to **CLI bridge mode**:
it spawns `sliver-client` as a child process, sends commands via stdin, and
parses JSON output. This works with any Sliver version ≥ 1.5 that has
`--json` output support.

Set the path in **Settings → Binary Paths → SLIVER-CLIENT BINARY**, or
via environment variable:

```bash
export SLIVER_CLIENT_PATH=/usr/local/bin/sliver-client
```

---

## Connecting

1. Launch Sliver server: `./sliver-server`
2. Generate operator config: `./sliver-server operator --name operator1 --lhost 10.0.0.1`
3. Open Sliver UI → **Settings** → set config path → **CONNECT**
4. Or: `./sliver-client` → `new-operator --name operator1 --lhost 10.0.0.1`
   then import the generated `.cfg` file

---

## Features

### Sessions
- Live-updating table with TanStack Table (sort, filter, paginate)
- Click any row → slide-in detail panel with 7 tabs:
  - **Shell** — xterm.js terminal wired to `execute_shell_command` Tauri command
  - **Files** — remote filesystem browser (`ls`, `cd`, `upload`, `download`)
  - **Procs** — process list with kill / migrate / procdump
  - **Network** — netstat + port forward + SOCKS5 management
  - **Execute** — Shell cmd / .NET assembly / Shellcode / MSF payload
  - **Privesc** — GetSystem / MakeToken / StealToken / Impersonate / Rev2Self
  - **Info** — full session metadata

### Beacons
- Async beacon table with interval/jitter display
- Task queue management (queue, view results, pending count)

### Generate
- 4-step wizard: Target → C2 Profiles → Options → Review & Generate
- Multiple C2 profile types: mTLS, WireGuard, HTTP/S, DNS
- Obfuscation options: garble, symbol stripping, evasion techniques
- Build history with download/regenerate/delete

### Listeners
- Start mTLS / WireGuard / HTTP / HTTPS / DNS / TCP Stager listeners
- Running jobs table with kill button
- Persistent listener support

### Loot
- Credential capture and file storage
- Filterable by type (credential / file / other)

### Websites
- HTTP C2 website content management
- Add/remove hosted paths and content types

### Armory
- Browse, install, update, remove aliases and extensions

### Operators
- Multiplayer operator list with online status
- Generate new operator configs
- Kick operators

### Settings
- Server connection config (path or manual host/port)
- Import `.cfg` files
- Binary paths, output directory
- Poll interval, notification preferences

---

## Event System

The Rust backend emits Tauri events that the frontend subscribes to via
`useSliverEvents()`:

| Event | Payload | Triggered by |
|-------|---------|-------------|
| `sessions:updated` | `{ sessions, newIds, deadIds }` | Polling loop (every N seconds) |
| `session:new` | `{ id, name, hostname, os }` | New implant callback |
| `session:dead` | `{ id, name }` | Session timeout/kill |
| `beacons:updated` | `{ beacons, newIds }` | Polling loop |
| `generate:progress` | `string` | Implant compilation |
| `transfer:progress` | `{ id, path, bytes, total, done }` | Upload/download |

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Esc` | Close detail panel / modal |
| `Ctrl+\`` | Toggle bottom console |

---

## License

MIT — use responsibly and only on systems you own or have explicit written
authorization to test.

---

Made with ❤️ by Perchant
