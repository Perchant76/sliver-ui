import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import { useUIStore } from "../../store/ui";
import { Card, CardHeader, Btn, TH, TD } from "../common/StatusDot";

interface ImplantBuild {
  name: string;
  os: string;
  arch: string;
  format: string;
  debug: boolean;
  obfuscated: boolean;
  createdAt: string;
}

const OS_ICON: Record<string, string> = { windows: "🪟", linux: "🐧", darwin: "🍎" };

export default function BuildsList() {
  const [builds, setBuilds] = useState<ImplantBuild[]>([]);
  const [loading, setLoading] = useState(false);
  const { addToast, addConsoleLine, connection } = useUIStore();

  async function load() {
    if (!connection.connected) return;
    setLoading(true);
    try {
      const result = await invoke<ImplantBuild[]>("list_implant_builds");
      setBuilds(result);
    } catch (e) {
      addToast(`Build list failed: ${e}`, "error");
    } finally {
      setLoading(false);
    }
  }

  async function deleteBuild(name: string) {
    try {
      await invoke("delete_implant_build", { name });
      addToast(`Build "${name}" deleted`, "warn");
      addConsoleLine(`[~] Deleted build: ${name}`, "cmd");
      load();
    } catch (e) {
      addToast(`Delete failed: ${e}`, "error");
    }
  }

  async function downloadBuild(name: string) {
    try {
      addToast(`Downloading ${name}…`, "info");
      addConsoleLine(`[~] Downloading build: ${name}`, "cmd");
      // invoke returns bytes — in a real app, save to disk via tauri-plugin-fs
      await invoke("get_implant_build", { name });
      addToast(`${name} downloaded`, "success");
    } catch (e) {
      addToast(`Download failed: ${e}`, "error");
    }
  }

  useEffect(() => { load(); }, [connection.connected]);

  return (
    <Card>
      <CardHeader
        title="PREVIOUS BUILDS"
        actions={
          <Btn size="sm" variant="ghost" onClick={load}>
            <RefreshCw size={11} className={loading ? "animate-spin" : ""} /> REFRESH
          </Btn>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["NAME", "OS/ARCH", "FORMAT", "FLAGS", "CREATED", "ACTIONS"].map((h) => <TH key={h}>{h}</TH>)}
            </tr>
          </thead>
          <tbody>
            {builds.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {connection.connected
                    ? "No builds yet — generate an implant above"
                    : "Not connected to server"}
                </td>
              </tr>
            ) : (
              builds.map((b) => (
                <tr
                  key={b.name}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}
                >
                  <TD>
                    <span style={{ color: "var(--blood-vivid)" }} className="font-mono font-bold">{b.name}</span>
                  </TD>
                  <TD>
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>
                      {OS_ICON[b.os] ?? "💻"} {b.os}/{b.arch}
                    </span>
                  </TD>
                  <TD>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border uppercase font-bold"
                      style={{ background: "var(--blood-dim)", borderColor: "var(--blood)", color: "var(--blood-vivid)" }}>
                      {b.format}
                    </span>
                  </TD>
                  <TD>
                    <div className="flex gap-1 flex-wrap">
                      {b.obfuscated && (
                        <span className="font-mono text-[9px] px-1.5 py-0.5 rounded" style={{ background: "rgba(167,139,250,0.15)", color: "#a78bfa" }}>OBF</span>
                      )}
                      {b.debug && (
                        <span className="font-mono text-[9px] px-1.5 py-0.5 rounded" style={{ background: "rgba(245,158,11,0.15)", color: "#F59E0B" }}>DBG</span>
                      )}
                    </div>
                  </TD>
                  <TD>
                    <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{b.createdAt}</span>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-1">
                      <Btn size="sm" variant="success" onClick={() => downloadBuild(b.name)} title="Download">
                        <Download size={11} />
                      </Btn>
                      <Btn size="sm" variant="ghost" onClick={() => addToast(`Regenerating ${b.name}…`, "info")} title="Regenerate">
                        ↺
                      </Btn>
                      <Btn size="sm" variant="danger" onClick={() => deleteBuild(b.name)} title="Delete">
                        <Trash2 size={11} />
                      </Btn>
                    </div>
                  </TD>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
