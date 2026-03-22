import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Wifi } from "lucide-react";
import { useUIStore } from "../store/ui";
import { PageHeader, StatCard, Card, CardHeader, StatusBadge, Btn, TH, TD, PerchantFooter, FormField, Input, Select } from "../components/common/StatusDot";

interface Job { id: number; name: string; description: string; protocol: string; port: number; }

export function Listeners() {
  const [jobs, setJobs]               = useState<Job[]>([]);
  const [showModal, setShowModal]     = useState(false);
  const [lType, setLType]             = useState("mtls");
  const [lHost, setLHost]             = useState("0.0.0.0");
  const [lPort, setLPort]             = useState("8888");
  const [lPersist, setLPersist]       = useState(true);
  const { addToast, addConsoleLine, connection } = useUIStore();

  async function loadJobs() {
    if (!connection.connected) return;
    try {
      const result = await invoke<Job[]>("list_jobs");
      setJobs(result);
    } catch (e) { addToast(`Failed to load jobs: ${e}`, "error"); }
  }

  useEffect(() => { loadJobs(); }, [connection.connected]);

  async function startListener() {
    try {
      const cmd = `start_${lType}_listener`;
      await invoke(cmd, { host: lHost, port: parseInt(lPort), persistent: lPersist });
      addToast(`${lType.toUpperCase()} listener started on :${lPort}`, "success");
      addConsoleLine(`[+] ${lType.toUpperCase()} listener :${lPort}`, "success");
      setShowModal(false);
      loadJobs();
    } catch (e) { addToast(`Failed to start listener: ${e}`, "error"); }
  }

  async function killJob(id: number) {
    try {
      await invoke("kill_job", { id });
      addToast(`Job ${id} killed`, "warn");
      loadJobs();
    } catch (e) { addToast(`Kill failed: ${e}`, "error"); }
  }

  const DEFAULT_PORTS: Record<string, string> = { mtls: "8888", wg: "51820", http: "80", https: "443", dns: "53", tcp: "9001" };

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader
        icon={<Wifi size={20} />}
        title="LISTENERS"
        subtitle="Active C2 listener jobs and handlers"
        actions={<Btn variant="primary" size="sm" onClick={() => setShowModal(true)}>+ NEW LISTENER</Btn>}
      />

      <div className="grid grid-cols-4 gap-3">
        <StatCard value={jobs.length} label="Running Jobs" color="green" />
        <StatCard value={jobs.filter(j => j.protocol === "mtls").length} label="mTLS" />
        <StatCard value={jobs.filter(j => j.protocol === "https" || j.protocol === "http").length} label="HTTP/S" />
        <StatCard value={jobs.filter(j => j.protocol === "dns").length} label="DNS" />
      </div>

      <Card>
        <CardHeader title="RUNNING JOBS" actions={<Btn size="sm" variant="ghost" onClick={loadJobs}>⟳ REFRESH</Btn>} />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>{["JOB ID", "TYPE", "HOST:PORT", "PERSISTENT", "STATUS", "ACTIONS"].map(h => <TH key={h}>{h}</TH>)}</tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                  {connection.connected ? "No active listeners" : "Not connected to server"}
                </td></tr>
              ) : jobs.map(j => (
                <tr key={j.id}>
                  <TD><span style={{ color: "var(--blood-vivid)" }}>{j.id}</span></TD>
                  <TD><span className="font-mono text-[10px] px-2 py-0.5 rounded border uppercase font-bold" style={{ background: "var(--blood-dim)", borderColor: "var(--blood)", color: "var(--blood-vivid)" }}>{j.protocol}</span></TD>
                  <TD>{j.name}</TD>
                  <TD><StatusBadge kind="alive" /></TD>
                  <TD><StatusBadge kind="alive" /></TD>
                  <TD><Btn size="sm" variant="danger" onClick={() => killJob(j.id)}>KILL</Btn></TD>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/80 z-[200] flex items-center justify-center" onClick={() => setShowModal(false)}>
          <div className="rounded-lg p-0 w-[480px]" style={{ background: "var(--bg-panel)", border: "1px solid var(--blood)", boxShadow: "0 0 60px rgba(139,0,0,0.4)" }} onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
              <span className="font-mono text-[14px] font-bold tracking-[2px] uppercase" style={{ color: "var(--blood-vivid)" }}>NEW LISTENER</span>
              <button onClick={() => setShowModal(false)} className="cursor-pointer" style={{ color: "var(--text-muted)" }}>✕</button>
            </div>
            <div className="p-6 flex flex-col gap-3">
              <FormField label="TYPE">
                <Select value={lType} onChange={v => { setLType(v); setLPort(DEFAULT_PORTS[v] || "8888"); }}>
                  {["mtls", "wg", "http", "https", "dns", "tcp"].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                </Select>
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="HOST"><Input value={lHost} onChange={setLHost} /></FormField>
                <FormField label="PORT"><Input value={lPort} onChange={setLPort} type="number" /></FormField>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={lPersist} onChange={e => setLPersist(e.target.checked)} style={{ accentColor: "var(--blood-vivid)" }} />
                <span className="font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>Persistent (restart-safe)</span>
              </label>
            </div>
            <div className="px-6 py-4 flex justify-end gap-2" style={{ borderTop: "1px solid var(--border)" }}>
              <Btn variant="ghost" onClick={() => setShowModal(false)}>CANCEL</Btn>
              <Btn variant="primary" onClick={startListener}>START LISTENER</Btn>
            </div>
          </div>
        </div>
      )}

      <PerchantFooter />
    </div>
  );
}
