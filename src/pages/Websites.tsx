import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Globe, Star, Users, Settings as SettingsIcon } from "lucide-react";
import { useUIStore } from "../store/ui";
import { PageHeader, Card, CardHeader, Btn, FormField, Input, Select, PerchantFooter, StatCard } from "../components/common/StatusDot";

// ─── Websites ─────────────────────────────────────────────────────────────
export function Websites() {
  const [websites, setWebsites] = useState<{ name: string; contents: Record<string, { path: string; contentType: string; size: number }> }[]>([]);
  const { connection, addToast } = useUIStore();

  useEffect(() => {
    if (!connection.connected) return;
    invoke<typeof websites>("list_websites").then(setWebsites).catch(e => addToast(`${e}`, "error"));
  }, [connection.connected]);

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader icon={<Globe size={20} />} title="WEBSITES" subtitle="HTTP C2 hosted content and payload delivery"
        actions={<Btn size="sm" variant="primary">+ NEW WEBSITE</Btn>} />
      <div className="grid grid-cols-2 gap-4">
        {websites.length === 0 ? (
          <Card className="col-span-2">
            <div className="py-16 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              {connection.connected ? "No websites configured" : "Not connected to server"}
            </div>
          </Card>
        ) : websites.map(w => (
          <div key={w.name} className="rounded p-4 cursor-pointer transition-all" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
            onMouseEnter={e => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-bright)")}
            onMouseLeave={e => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)")}>
            <div className="font-mono text-[14px] font-bold mb-1" style={{ color: "var(--blood-vivid)" }}>{w.name}</div>
            <div className="font-mono text-[11px] mb-3" style={{ color: "var(--text-muted)" }}>{Object.keys(w.contents).length} paths</div>
            {Object.entries(w.contents).map(([path, c]) => (
              <div key={path} className="font-mono text-[11px] mb-1" style={{ color: "var(--text-secondary)" }}>
                <span style={{ color: "var(--blood-vivid)" }}>{path}</span> — {c.contentType} — {(c.size/1024).toFixed(1)} KB
              </div>
            ))}
            <div className="flex gap-2 mt-3">
              <Btn size="sm" variant="ghost">+ ADD CONTENT</Btn>
              <Btn size="sm" variant="danger" onClick={() => invoke("delete_website", { name: w.name }).then(() => addToast(`${w.name} deleted`, "warn"))}>DELETE</Btn>
            </div>
          </div>
        ))}
      </div>
      <PerchantFooter />
    </div>
  );
}

// ─── Armory ───────────────────────────────────────────────────────────────
interface ArmoryPkg { name: string; commandName: string; version: string; isAlias: boolean; help: string; }
export function Armory() {
  const [pkgs, setPkgs]   = useState<ArmoryPkg[]>([]);
  const [query, setQuery] = useState("");
  const [tab, setTab]     = useState<"packages" | "aliases" | "extensions">("packages");
  const { connection, addToast } = useUIStore();

  useEffect(() => {
    if (!connection.connected) return;
    invoke<ArmoryPkg[]>("armory_list", { showExts: true, armoryName: "" }).then(setPkgs).catch(e => addToast(`${e}`, "error"));
  }, [connection.connected]);

  const filtered = pkgs.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || p.help.toLowerCase().includes(query.toLowerCase()));
  const aliases    = filtered.filter(p => p.isAlias);
  const extensions = filtered.filter(p => !p.isAlias);

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader icon={<Star size={20} />} title="ARMORY" subtitle="Extensions, aliases, and post-exploitation modules"
        actions={
          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search packages…"
                className="pl-8 pr-3 py-1.5 rounded border font-mono text-[12px] outline-none w-48"
                style={{ background: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
                onFocus={e => ((e.target as HTMLInputElement).style.borderColor = "var(--blood-bright)")}
                onBlur={e  => ((e.target as HTMLInputElement).style.borderColor = "var(--border)")} />
              <span className="absolute left-2.5 font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>🔍</span>
            </div>
            <Btn size="sm" variant="ghost" onClick={() => invoke("armory_list", { showExts: true, armoryName: "" }).then(r => setPkgs(r as ArmoryPkg[])).catch(e => addToast(`${e}`, "error"))}>⟳ UPDATE INDEX</Btn>
          </div>
        }
      />

      <div className="flex" style={{ borderBottom: "1px solid var(--border)" }}>
        {(["packages", "aliases", "extensions"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer border-b-2 transition-all"
            style={{ color: tab === t ? "var(--blood-vivid)" : "var(--text-muted)", borderBottomColor: tab === t ? "var(--blood-vivid)" : "transparent", marginBottom: -1, background: "transparent" }}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {tab === "packages" && (
        <div className="grid grid-cols-2 gap-3">
          {filtered.length === 0 ? (
            <div className="col-span-2 py-16 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              {connection.connected ? "No packages found" : "Not connected to server"}
            </div>
          ) : filtered.map(p => (
            <div key={p.name} className="rounded p-4 flex justify-between items-start gap-3 transition-all"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
              onMouseEnter={e => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-bright)")}
              onMouseLeave={e => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)")}>
              <div className="flex-1">
                <div className="font-mono text-[13px] font-bold" style={{ color: "var(--text-primary)" }}>{p.name}</div>
                <div className="text-[12px] mt-1 mb-2" style={{ color: "var(--text-muted)", fontFamily: "IBM Plex Sans, sans-serif" }}>{p.help || "No description"}</div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded border" style={{ background: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-muted)" }}>{p.version || "latest"}</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <Btn size="sm" variant="primary" onClick={() => invoke("armory_install", { pkgName: p.name, version: "", force: false, armoryName: "" }).then(() => addToast(`${p.name} installed`, "success")).catch(e => addToast(`${e}`, "error"))}>INSTALL</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {(tab === "aliases" || tab === "extensions") && (
        <Card>
          <div className="py-12 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
            {connection.connected ? `No ${tab} installed` : "Not connected to server"}
          </div>
        </Card>
      )}

      <PerchantFooter />
    </div>
  );
}

// ─── Operators ────────────────────────────────────────────────────────────
export function Operators() {
  const [ops, setOps] = useState<{ name: string; online: boolean }[]>([]);
  const { connection, addToast } = useUIStore();

  useEffect(() => {
    if (!connection.connected) return;
    invoke<typeof ops>("list_operators").then(setOps).catch(e => addToast(`${e}`, "error"));
  }, [connection.connected]);

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader icon={<Users size={20} />} title="OPERATORS" subtitle="Connected multiplayer operators and access control"
        actions={<Btn size="sm" variant="primary">+ NEW OPERATOR CONFIG</Btn>} />
      <div className="grid grid-cols-4 gap-3">
        <StatCard value={ops.filter(o => o.online).length} label="Connected Ops" color="green" />
        <StatCard value={ops.filter(o => !o.online).length} label="Offline" />
        <StatCard value={0} label="Server Owner" />
        <StatCard value={0} label="Kicked" color="red" />
      </div>
      <div className="flex flex-col gap-2">
        {ops.length === 0 ? (
          <Card>
            <div className="py-12 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              {connection.connected ? "No operators connected" : "Not connected to server"}
            </div>
          </Card>
        ) : ops.map(op => (
          <div key={op.name} className="flex items-center gap-4 p-4 rounded transition-all" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-mono text-[14px] font-bold flex-shrink-0"
              style={{ background: "var(--blood-dim)", border: "2px solid var(--blood)", color: "var(--blood-vivid)" }}>
              {op.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="font-mono text-[13px] font-bold">{op.name}</div>
              <div className="font-mono text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                {op.online ? "Online now" : "Offline"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`font-mono text-[10px] px-2 py-0.5 rounded border font-bold uppercase ${op.online ? "text-green-400 border-green-400/40 bg-green-400/10" : "border-[var(--blood)] text-[var(--blood-vivid)] bg-[var(--blood-dim)]"}`}>
                {op.online ? "ONLINE" : "OFFLINE"}
              </span>
              {op.online && <Btn size="sm" variant="danger" onClick={() => invoke("kick_operator", { name: op.name }).then(() => addToast(`${op.name} kicked`, "warn"))}>KICK</Btn>}
            </div>
          </div>
        ))}
      </div>
      <PerchantFooter />
    </div>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────
export function Settings() {
  const [cfgPath, setCfgPath]   = useState("");
  const [sHost, setSHost]       = useState("10.0.0.1");
  const [sPort, setSPort]       = useState("31337");
  const [binPath, setBinPath]   = useState("/usr/local/bin/sliver-client");
  const [outDir, setOutDir]     = useState("~/sliver-output");
  const [pollInt, setPollInt]   = useState("5");
  const { addToast, setConnection, addConsoleLine, connection } = useUIStore();

  useEffect(() => {
    invoke<{ sliverClientPath: string; outputDirectory: string; pollIntervalSecs: number }>("get_config")
      .then(cfg => {
        setBinPath(cfg.sliverClientPath);
        setOutDir(cfg.outputDirectory);
        setPollInt(String(cfg.pollIntervalSecs));
      }).catch(() => {});
  }, []);

  async function handleConnect() {
    try {
      const result = await invoke<{ connected: boolean; host: string; port: number; operator: string; version: string }>(
        "connect_to_server", { configPath: cfgPath }
      );
      setConnection(result);
      addToast(`Connected to ${result.host}:${result.port} as ${result.operator}`, "success");
      addConsoleLine(`[+] Connected to ${result.host}:${result.port}`, "success");
    } catch (e) {
      addToast(`Connection failed: ${e}`, "error");
      addConsoleLine(`[!] connect_to_server error: ${e}`, "error");
    }
  }

  async function saveSettings() {
    try {
      await invoke("save_config", {
        config: {
          sliverClientPath: binPath,
          outputDirectory: outDir,
          pollIntervalSecs: parseInt(pollInt),
          terminalFontSize: 13,
          logLevel: "info",
          notifications: { newSession: true, sessionLost: true, beaconTaskComplete: false, canaryTriggered: true, newOperator: false },
          lastServerConfig: cfgPath || null,
        }
      });
      addToast("Settings saved", "success");
    } catch (e) { addToast(`Save failed: ${e}`, "error"); }
  }

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader icon={<SettingsIcon size={20} />} title="SETTINGS" subtitle="Application configuration and server connection" />
      <div className="grid grid-cols-2 gap-5">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="SERVER CONNECTION" />
            <div className="p-4 flex flex-col gap-3">
              <FormField label="OPERATOR CONFIG FILE (.cfg)">
                <div className="flex gap-2">
                  <Input value={cfgPath} onChange={setCfgPath} placeholder="~/.sliver-client/configs/default.cfg" className="flex-1" />
                </div>
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="SERVER HOST"><Input value={sHost} onChange={setSHost} /></FormField>
                <FormField label="gRPC PORT"><Input value={sPort} onChange={setSPort} type="number" /></FormField>
              </div>
              <div className="flex gap-2 pt-1">
                <Btn variant="primary" onClick={handleConnect}>
                  {connection.connected ? "RECONNECT" : "CONNECT"}
                </Btn>
                <Btn variant="ghost" onClick={() => invoke("import_server_config", { path: cfgPath }).then(() => addToast("Config imported", "success")).catch(e => addToast(`${e}`, "error"))}>
                  IMPORT .CFG
                </Btn>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="BINARY PATHS" />
            <div className="p-4 flex flex-col gap-3">
              <FormField label="SLIVER-CLIENT BINARY">
                <Input value={binPath} onChange={setBinPath} placeholder="/usr/local/bin/sliver-client" />
              </FormField>
              <FormField label="OUTPUT DIRECTORY">
                <Input value={outDir} onChange={setOutDir} placeholder="~/sliver-output" />
              </FormField>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="INTERFACE" />
            <div className="p-4 flex flex-col gap-3">
              <FormField label="POLL INTERVAL (seconds)">
                <Select value={pollInt} onChange={setPollInt}>
                  {["5","10","30","60"].map(v => <option key={v} value={v}>{v} seconds</option>)}
                </Select>
              </FormField>
            </div>
          </Card>

          <Card>
            <CardHeader title="NOTIFICATIONS" />
            <div className="p-4 flex flex-col gap-3">
              {[
                "New session callback",
                "Session lost / dead",
                "Beacon task completed",
                "Canary triggered",
                "New operator connected",
              ].map(label => (
                <label key={label} className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" defaultChecked={label !== "Beacon task completed" && label !== "New operator connected"} style={{ accentColor: "var(--blood-vivid)" }} />
                  <span className="font-mono text-[12px]" style={{ color: "var(--text-secondary)" }}>{label}</span>
                </label>
              ))}
            </div>
          </Card>

          <Btn variant="primary" className="w-full justify-center py-3" onClick={saveSettings}>SAVE SETTINGS</Btn>
        </div>
      </div>

      <PerchantFooter />
    </div>
  );
}
