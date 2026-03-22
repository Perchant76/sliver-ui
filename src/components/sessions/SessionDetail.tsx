import { useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { X, Terminal as TermIcon, FolderOpen, Cpu, Network, Play, ShieldAlert, Info } from "lucide-react";
import { Session } from "../../store/sessions";
import { useUIStore } from "../../store/ui";
import TerminalPane from "../common/Terminal";
import { Btn, Card, CardHeader, StatusBadge, PerchantFooter, FormField, Input, Select } from "../common/StatusDot";

interface Props {
  session: Session | null;
  onClose: () => void;
}

type Tab = "shell" | "fs" | "procs" | "net" | "exec" | "priv" | "info";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "shell", label: "SHELL",  icon: TermIcon    },
  { id: "fs",    label: "FILES",  icon: FolderOpen  },
  { id: "procs", label: "PROCS",  icon: Cpu         },
  { id: "net",   label: "NETWORK",icon: Network     },
  { id: "exec",  label: "EXECUTE",icon: Play        },
  { id: "priv",  label: "PRIVESC",icon: ShieldAlert },
  { id: "info",  label: "INFO",   icon: Info        },
];

export default function SessionDetail({ session, onClose }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("shell");
  const { addToast, addConsoleLine } = useUIStore();

  const handleShellCmd = useCallback(
    async (cmd: string) => {
      if (!session) return;
      try {
        addConsoleLine(`[~] execute_shell_command ${session.id}: ${cmd}`, "cmd");
        await invoke("execute_shell_command", {
          id: session.id,
          isBeacon: false,
          command: cmd.split(" ")[0],
          args: cmd.split(" ").slice(1),
        });
      } catch (e) {
        addToast(`Command error: ${e}`, "error");
      }
    },
    [session, addToast, addConsoleLine],
  );

  if (!session) return null;

  return (
    <div
      className="fixed top-[52px] right-0 bottom-[180px] flex flex-col z-[100]"
      style={{
        width: 580,
        background: "var(--bg-panel)",
        borderLeft: "1px solid var(--blood)",
        boxShadow: "-10px 0 40px rgba(0,0,0,0.6)",
        animation: "slide-in-right 0.25s ease",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-secondary)" }}
      >
        <div>
          <div className="font-mono text-[14px] font-bold tracking-[2px]" style={{ color: "var(--blood-vivid)" }}>
            {session.id.slice(0, 8).toUpperCase()}
          </div>
          <div className="font-mono text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>
            {session.hostname} · {session.username} · {session.os}/{session.arch}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge kind={session.isDead ? "dead" : "alive"} />
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded border transition-all cursor-pointer"
            style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "var(--blood-dim)";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--blood)";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--blood-vivid)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "transparent";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)";
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex flex-shrink-0" style={{ borderBottom: "1px solid var(--border)" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className="flex items-center gap-1.5 px-3 py-2.5 font-mono text-[11px] font-semibold cursor-pointer transition-all border-b-2"
            style={{
              color: activeTab === t.id ? "var(--blood-vivid)" : "var(--text-muted)",
              borderBottomColor: activeTab === t.id ? "var(--blood-vivid)" : "transparent",
              background: "transparent",
              marginBottom: -1,
            }}
          >
            <t.icon size={11} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "shell" && (
          <div className="flex flex-col gap-2 h-full">
            <div style={{ height: 340 }}>
              <TerminalPane sessionId={session.id} onCommand={handleShellCmd} />
            </div>
            <div className="flex gap-2">
              <Btn size="sm" variant="ghost" onClick={() => addToast("Screenshot sent", "success")}>
                📸 Screenshot
              </Btn>
              <Btn size="sm" variant="ghost">
                📋 Clipboard
              </Btn>
            </div>
          </div>
        )}

        {activeTab === "fs" && <FilesystemTab session={session} />}
        {activeTab === "procs" && <ProcessTab session={session} />}
        {activeTab === "net" && <NetworkTab session={session} />}
        {activeTab === "exec" && <ExecuteTab session={session} />}
        {activeTab === "priv" && <PrivescTab session={session} />}
        {activeTab === "info" && <InfoTab session={session} />}
      </div>

      <PerchantFooter />
    </div>
  );
}

// ─── Filesystem tab ───────────────────────────────────────────────────────
function FilesystemTab({ session }: { session: Session }) {
  const [path, setPath] = useState("C:\\Users\\");
  const [files, setFiles] = useState<{ name: string; isDir: boolean; size: number; modeString: string }[]>([]);
  const { addToast } = useUIStore();

  async function loadDir(p: string) {
    try {
      const result = await invoke<{ path: string; files: typeof files }>("ls", { id: session.id, path: p });
      setPath(result.path);
      setFiles(result.files);
    } catch (e) {
      addToast(`ls failed: ${e}`, "error");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input value={path} onChange={setPath} className="flex-1" />
        <Btn size="sm" variant="ghost" onClick={() => loadDir(path)}>GO</Btn>
        <Btn size="sm" variant="ghost">↑ UPLOAD</Btn>
      </div>
      <div className="overflow-x-auto rounded" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["", "NAME", "SIZE", "PERMS", "ACTIONS"].map((h) => (
                <th key={h} className="px-3 py-2 text-left font-mono text-[10px] font-bold tracking-widest uppercase" style={{ background: "var(--bg-secondary)", color: "var(--text-muted)", borderBottom: "1px solid var(--blood)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {files.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>Navigate to a directory</td></tr>
            ) : (
              files.map((f) => (
                <tr key={f.name} className="cursor-pointer" onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")} onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}>
                  <td className="px-3 py-2 font-mono text-[12px]" style={{ borderBottom: "1px solid var(--border-subtle)" }}>{f.isDir ? "📁" : "📄"}</td>
                  <td className="px-3 py-2 font-mono text-[12px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: f.isDir ? "var(--blood-vivid)" : "var(--text-primary)" }}>{f.name}</td>
                  <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>{f.isDir ? "—" : `${(f.size / 1024).toFixed(1)} KB`}</td>
                  <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>{f.modeString}</td>
                  <td className="px-3 py-2" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <div className="flex gap-1">
                      {f.isDir ? <Btn size="sm" variant="ghost" onClick={() => loadDir(`${path}/${f.name}`)}>→</Btn>
                               : <><Btn size="sm" variant="ghost">CAT</Btn><Btn size="sm" variant="success">↓</Btn></>}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Process tab ──────────────────────────────────────────────────────────
function ProcessTab({ session }: { session: Session }) {
  const [procs, setProcs] = useState<{ pid: number; ppid: number; executable: string; owner: string; arch: string }[]>([]);
  const { addToast } = useUIStore();

  async function loadProcs() {
    try {
      const result = await invoke<typeof procs>("ps", { id: session.id });
      setProcs(result);
    } catch (e) { addToast(`ps failed: ${e}`, "error"); }
  }

  return (
    <div className="flex flex-col gap-3">
      <Btn size="sm" variant="ghost" onClick={loadProcs}>⟳ REFRESH PROCESSES</Btn>
      <div className="overflow-x-auto rounded" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full border-collapse">
          <thead>
            <tr>{["PID", "PPID", "NAME", "OWNER", "ARCH", "ACTIONS"].map((h) => (
              <th key={h} className="px-3 py-2 text-left font-mono text-[10px] font-bold tracking-widest uppercase" style={{ background: "var(--bg-secondary)", color: "var(--text-muted)", borderBottom: "1px solid var(--blood)" }}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {procs.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>Click REFRESH to load processes</td></tr>
            ) : procs.map((p) => (
              <tr key={p.pid} onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")} onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--blood-vivid)" }}>{p.pid}</td>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>{p.ppid}</td>
                <td className="px-3 py-2 font-mono text-[12px]" style={{ borderBottom: "1px solid var(--border-subtle)" }}>{p.executable}</td>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>{p.owner}</td>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)" }}>{p.arch}</td>
                <td className="px-3 py-2" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  <div className="flex gap-1">
                    <Btn size="sm" variant="danger" onClick={() => invoke("kill_process", { id: session.id, pid: p.pid, force: false }).then(() => addToast(`PID ${p.pid} killed`, "warn"))}>KILL</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => invoke("migrate", { id: session.id, pid: p.pid }).then(() => addToast(`Migrated to ${p.pid}`, "success"))}>MIGRATE</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => invoke("procdump", { id: session.id, pid: p.pid }).then(() => addToast(`Dump saved`, "success"))}>DUMP</Btn>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Network tab ──────────────────────────────────────────────────────────
function NetworkTab({ session }: { session: Session }) {
  const [connections, setConnections] = useState<{ localAddr: string; remoteAddr: string; state: string; protocol: string }[]>([]);
  const { addToast } = useUIStore();

  async function loadNetstat() {
    try {
      const result = await invoke<typeof connections>("netstat", { id: session.id, tcp: true, udp: true, ipv4: true, ipv6: false, listening: true });
      setConnections(result);
    } catch (e) { addToast(`netstat failed: ${e}`, "error"); }
  }

  return (
    <div className="flex flex-col gap-3">
      <Btn size="sm" variant="ghost" onClick={loadNetstat}>⟳ NETSTAT</Btn>
      <div className="overflow-x-auto rounded" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full border-collapse">
          <thead>
            <tr>{["PROTO", "LOCAL", "REMOTE", "STATE"].map((h) => (
              <th key={h} className="px-3 py-2 text-left font-mono text-[10px] font-bold tracking-widest uppercase" style={{ background: "var(--bg-secondary)", color: "var(--text-muted)", borderBottom: "1px solid var(--blood)" }}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {connections.length === 0 ? (
              <tr><td colSpan={4} className="py-8 text-center font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>Click NETSTAT to load</td></tr>
            ) : connections.map((c, i) => (
              <tr key={i} onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")} onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)" }}>{c.protocol}</td>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)" }}>{c.localAddr}</td>
                <td className="px-3 py-2 font-mono text-[11px]" style={{ borderBottom: "1px solid var(--border-subtle)", color: c.remoteAddr !== "*:*" ? "var(--blood-vivid)" : "var(--text-muted)" }}>{c.remoteAddr}</td>
                <td className="px-3 py-2" style={{ borderBottom: "1px solid var(--border-subtle)" }}><StatusBadge kind={c.state === "ESTABLISHED" ? "alive" : "pending"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Execute tab ──────────────────────────────────────────────────────────
function ExecuteTab({ session }: { session: Session }) {
  const [subTab, setSubTab] = useState<"shell" | "dotnet" | "shellcode" | "msf">("shell");
  const [cmd, setCmd]       = useState("");
  const [output, setOutput] = useState("");
  const { addToast, addConsoleLine } = useUIStore();

  async function runShell() {
    try {
      const result = await invoke<{ stdout: string; stderr: string }>("execute_shell_command", {
        id: session.id, isBeacon: false,
        command: cmd.split(" ")[0],
        args: cmd.split(" ").slice(1),
      });
      setOutput(result.stdout + (result.stderr ? `\nSTDERR: ${result.stderr}` : ""));
      addConsoleLine(`[+] execute_shell_command output received`, "success");
    } catch (e) {
      addToast(`Execute error: ${e}`, "error");
      setOutput(String(e));
    }
  }

  const subTabs = ["shell", "dotnet", "shellcode", "msf"] as const;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-0" style={{ borderBottom: "1px solid var(--border)" }}>
        {subTabs.map((t) => (
          <button
            key={t}
            onClick={() => setSubTab(t)}
            className="px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer border-b-2 transition-all"
            style={{
              color: subTab === t ? "var(--blood-vivid)" : "var(--text-muted)",
              borderBottomColor: subTab === t ? "var(--blood-vivid)" : "transparent",
              marginBottom: -1,
              background: "transparent",
            }}
          >
            {t === "dotnet" ? ".NET" : t.toUpperCase()}
          </button>
        ))}
      </div>

      {subTab === "shell" && (
        <div className="flex flex-col gap-3">
          <FormField label="COMMAND">
            <Input value={cmd} onChange={setCmd} placeholder="cmd.exe /c whoami /all" />
          </FormField>
          <Btn variant="primary" onClick={runShell}>EXECUTE</Btn>
          {output && (
            <div className="font-mono text-[11px] p-3 rounded" style={{ background: "#000", border: "1px solid var(--border)", color: "#a0e4a0", lineHeight: 1.7 }}>
              {output}
            </div>
          )}
        </div>
      )}

      {subTab === "dotnet" && (
        <div className="flex flex-col gap-3">
          <FormField label=".NET ASSEMBLY PATH">
            <Input value="" onChange={() => {}} placeholder="/path/to/SharpHound.exe" />
          </FormField>
          <FormField label="ARGUMENTS">
            <Input value="" onChange={() => {}} placeholder="-c All --outputdirectory C:\temp" />
          </FormField>
          <Btn variant="primary" onClick={() => addToast("execute-assembly requires proto stubs", "warn")}>EXECUTE ASSEMBLY</Btn>
        </div>
      )}

      {subTab === "shellcode" && (
        <div className="flex flex-col gap-3">
          <FormField label="SHELLCODE FILE (.bin)">
            <Input value="" onChange={() => {}} placeholder="/path/to/payload.bin" />
          </FormField>
          <FormField label="INJECT INTO PID (0 = self)">
            <Input value="0" onChange={() => {}} type="number" />
          </FormField>
          <Btn variant="danger" onClick={() => addToast("Shellcode injection requires proto stubs", "warn")}>INJECT SHELLCODE</Btn>
        </div>
      )}

      {subTab === "msf" && (
        <div className="flex flex-col gap-3">
          <FormField label="MSF PAYLOAD">
            <Input value="windows/x64/meterpreter/reverse_https" onChange={() => {}} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="LHOST"><Input value="" onChange={() => {}} placeholder="10.0.0.1" /></FormField>
            <FormField label="LPORT"><Input value="4444" onChange={() => {}} type="number" /></FormField>
          </div>
          <Btn variant="danger" onClick={() => addToast("MSF payload requires proto stubs", "warn")}>EXECUTE MSF PAYLOAD</Btn>
        </div>
      )}
    </div>
  );
}

// ─── Privesc tab ──────────────────────────────────────────────────────────
function PrivescTab({ session }: { session: Session }) {
  const { addToast } = useUIStore();
  const actions = [
    { label: "🔺 GET SYSTEM",    fn: () => invoke("get_system",   { id: session.id, process: "spoolsv.exe" }).then(() => addToast("SYSTEM escalation attempted", "warn")),  variant: "danger"  as const },
    { label: "🎫 MAKE TOKEN",    fn: () => addToast("Token creation requires proto stubs", "warn"), variant: "ghost"   as const },
    { label: "🏴 STEAL TOKEN",   fn: () => addToast("Token theft requires proto stubs", "warn"),    variant: "ghost"   as const },
    { label: "👤 IMPERSONATE",   fn: () => addToast("Impersonate requires proto stubs", "warn"),    variant: "ghost"   as const },
    { label: "↩️ REV2SELF",      fn: () => invoke("rev2self", { id: session.id }).then(() => addToast("Reverted to self", "success")), variant: "ghost" as const },
    { label: "🔍 GET PRIVS",     fn: () => invoke("get_privs", { id: session.id }).then(() => addToast("Privs loaded — check console", "info")), variant: "ghost" as const },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {actions.map(({ label, fn, variant }) => (
        <Btn key={label} variant={variant} className="justify-center py-3" onClick={fn}>{label}</Btn>
      ))}
    </div>
  );
}

// ─── Info tab ─────────────────────────────────────────────────────────────
function InfoTab({ session }: { session: Session }) {
  const rows: [string, string][] = [
    ["SESSION ID",      session.id],
    ["NAME",            session.name],
    ["HOSTNAME",        session.hostname],
    ["USERNAME",        session.username],
    ["OS",              session.os],
    ["ARCH",            session.arch],
    ["REMOTE ADDR",     session.remoteAddress],
    ["TRANSPORT",       session.transport],
    ["ACTIVE C2",       session.activeC2],
    ["PID",             String(session.pid)],
    ["LOCALE",          session.locale],
    ["FIRST CONTACT",   session.firstContact],
    ["LAST CHECK-IN",   session.lastCheckin],
    ["RECONNECT INT",   `${session.reconnectInterval}s`],
  ];
  return (
    <table className="w-full">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td className="py-2 pr-4 font-mono text-[10px] font-bold tracking-widest uppercase whitespace-nowrap" style={{ color: "var(--text-muted)" }}>{k}</td>
            <td className="py-2 font-mono text-[12px]" style={{ color: k === "SESSION ID" || k === "ACTIVE C2" ? "var(--blood-vivid)" : "var(--text-primary)", borderBottom: "1px solid var(--border-subtle)" }}>{v || "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
