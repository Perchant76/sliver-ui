import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Package } from "lucide-react";
import { useUIStore } from "../store/ui";
import { PageHeader, StatCard, Card, CardHeader, Btn, TH, TD, PerchantFooter } from "../components/common/StatusDot";

interface LootEntry { id: string; name: string; fileType: string; credentialType: string; originName: string; }

export function Loot() {
  const [loot, setLoot]     = useState<LootEntry[]>([]);
  const [tab, setTab]       = useState<"all" | "creds" | "files">("all");
  const { addToast, connection } = useUIStore();

  async function load() {
    if (!connection.connected) return;
    try { setLoot(await invoke<LootEntry[]>("list_loot")); }
    catch (e) { addToast(`Loot load failed: ${e}`, "error"); }
  }

  useEffect(() => { load(); }, [connection.connected]);

  const creds = loot.filter(l => l.fileType === "credential" || l.credentialType !== "");
  const files  = loot.filter(l => l.fileType !== "credential");

  const displayLoot = tab === "all" ? loot : tab === "creds" ? creds : files;

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader icon={<Package size={20} />} title="LOOT" subtitle="Collected credentials, files, and artifacts"
        actions={<Btn size="sm" variant="primary">+ ADD LOOT</Btn>} />

      <div className="grid grid-cols-4 gap-3">
        <StatCard value={loot.length}  label="Total Loot"   color="red" />
        <StatCard value={creds.length} label="Credentials" />
        <StatCard value={files.length} label="Files" />
        <StatCard value={0}            label="Other" />
      </div>

      {/* Tabs */}
      <div className="flex" style={{ borderBottom: "1px solid var(--border)" }}>
        {(["all", "creds", "files"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer border-b-2 transition-all"
            style={{ color: tab === t ? "var(--blood-vivid)" : "var(--text-muted)", borderBottomColor: tab === t ? "var(--blood-vivid)" : "transparent", marginBottom: -1, background: "transparent" }}>
            {t === "all" ? "ALL LOOT" : t === "creds" ? "CREDENTIALS" : "FILES"}
          </button>
        ))}
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead><tr>{["", "NAME", "TYPE", "CREDENTIAL TYPE", "SOURCE", "ACTIONS"].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
            <tbody>
              {displayLoot.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                  {connection.connected ? "No loot collected yet" : "Not connected to server"}
                </td></tr>
              ) : displayLoot.map(l => (
                <tr key={l.id} onMouseEnter={e => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")} onMouseLeave={e => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}>
                  <TD>{l.fileType === "credential" ? "🔑" : "📄"}</TD>
                  <TD><span style={{ color: "var(--blood-vivid)" }}>{l.name}</span></TD>
                  <TD><span className="font-mono text-[10px] px-2 py-0.5 rounded border uppercase" style={{ background: "rgba(245,158,11,0.1)", borderColor: "rgba(245,158,11,0.4)", color: "#F59E0B" }}>{l.fileType}</span></TD>
                  <TD><span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{l.credentialType || "—"}</span></TD>
                  <TD><span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{l.originName || "—"}</span></TD>
                  <TD>
                    <div className="flex gap-1">
                      <Btn size="sm" variant="ghost">VIEW</Btn>
                      <Btn size="sm" variant="danger" onClick={() => invoke("delete_loot", { id: l.id }).then(() => { addToast("Loot deleted", "warn"); load(); })}>DEL</Btn>
                    </div>
                  </TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PerchantFooter />
    </div>
  );
}
