import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Plus, RefreshCw } from "lucide-react";
import { useUIStore } from "../../store/ui";
import { StatusBadge, Btn, TH, TD, FormField, Input, Select } from "../common/StatusDot";

interface BeaconTask {
  id: string;
  beaconId: string;
  createdAt: string;
  sentAt: string;
  completedAt: string;
  requestName: string;
  description: string;
  state: string;
}

interface TaskResult {
  id: string;
  output: string;
  err: string;
}

interface Props {
  beaconId: string;
  beaconName: string;
}

export default function TaskQueue({ beaconId, beaconName }: Props) {
  const [tasks, setTasks]         = useState<BeaconTask[]>([]);
  const [showForm, setShowForm]   = useState(false);
  const [taskType, setTaskType]   = useState("shell");
  const [taskCmd, setTaskCmd]     = useState("");
  const [taskArgs, setTaskArgs]   = useState("");
  const [result, setResult]       = useState<TaskResult | null>(null);
  const [loading, setLoading]     = useState(false);
  const { addToast, addConsoleLine } = useUIStore();

  async function loadTasks() {
    setLoading(true);
    try {
      const t = await invoke<BeaconTask[]>("list_beacon_tasks", { id: beaconId });
      setTasks(t);
    } catch (e) {
      addToast(`Task list failed: ${e}`, "error");
    } finally {
      setLoading(false);
    }
  }

  async function viewResult(taskId: string) {
    try {
      const r = await invoke<TaskResult>("get_beacon_task_result", { taskId });
      setResult(r);
    } catch (e) {
      addToast(`Result fetch failed: ${e}`, "error");
    }
  }

  async function queueTask() {
    try {
      // The actual invoke depends on taskType — route to the correct command
      const cmdMap: Record<string, string> = {
        shell:     "execute_shell_command",
        ps:        "ps",
        ls:        "ls",
        screenshot:"screenshotter",
        download:  "download",
        upload:    "upload",
      };
      const cmd = cmdMap[taskType] ?? "execute_shell_command";
      await invoke(cmd, {
        id: beaconId,
        isBeacon: true,
        command: taskCmd,
        args: taskArgs.split(" ").filter(Boolean),
        path: taskCmd, // for ls/download
      });
      addToast(`Task queued for next check-in`, "success");
      addConsoleLine(`[~] Task queued on beacon ${beaconId}: ${taskType} ${taskCmd}`, "cmd");
      setShowForm(false);
      setTaskCmd("");
      setTaskArgs("");
      loadTasks();
    } catch (e) {
      addToast(`Queue failed: ${e}`, "error");
    }
  }

  useEffect(() => { loadTasks(); }, [beaconId]);

  const stateToKind = (s: string): "alive" | "dead" | "pending" | "complete" =>
    s === "completed" ? "complete" : s === "pending" ? "pending" : s === "cancelled" ? "dead" : "pending";

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-[12px] font-bold" style={{ color: "var(--text-primary)" }}>
            TASK QUEUE — <span style={{ color: "var(--blood-vivid)" }}>{beaconName}</span>
          </div>
          <div className="font-mono text-[10px] mt-0.5" style={{ color: "var(--text-muted)" }}>
            Tasks are sent on next beacon check-in
          </div>
        </div>
        <div className="flex gap-2">
          <Btn size="sm" variant="ghost" onClick={loadTasks}>
            <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
          </Btn>
          <Btn size="sm" variant="primary" onClick={() => setShowForm((v) => !v)}>
            <Plus size={11} /> NEW TASK
          </Btn>
        </div>
      </div>

      {/* New task form */}
      {showForm && (
        <div className="rounded p-4 flex flex-col gap-3" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="TASK TYPE">
              <Select value={taskType} onChange={setTaskType}>
                <option value="shell">Shell Command</option>
                <option value="ps">Process List</option>
                <option value="ls">Directory List</option>
                <option value="screenshot">Screenshot</option>
                <option value="download">Download File</option>
                <option value="upload">Upload File</option>
              </Select>
            </FormField>
            <FormField label="COMMAND / PATH">
              <Input value={taskCmd} onChange={setTaskCmd} placeholder="whoami /all" />
            </FormField>
          </div>
          {(taskType === "shell") && (
            <FormField label="ARGUMENTS">
              <Input value={taskArgs} onChange={setTaskArgs} placeholder="Optional arguments…" />
            </FormField>
          )}
          <div className="flex gap-2 justify-end">
            <Btn size="sm" variant="ghost" onClick={() => setShowForm(false)}>CANCEL</Btn>
            <Btn size="sm" variant="primary" onClick={queueTask}>QUEUE TASK</Btn>
          </div>
        </div>
      )}

      {/* Task table */}
      <div className="overflow-x-auto rounded" style={{ border: "1px solid var(--border)" }}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["TASK ID", "TYPE", "DESCRIPTION", "CREATED", "STATE", "RESULT"].map((h) => <TH key={h}>{h}</TH>)}
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {loading ? "Loading tasks…" : "No tasks queued yet"}
                </td>
              </tr>
            ) : (
              tasks.map((t) => (
                <tr key={t.id} onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")} onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}>
                  <TD><span style={{ color: "var(--blood-vivid)" }}>{t.id.slice(0, 8)}</span></TD>
                  <TD>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border uppercase font-bold"
                      style={{ background: "var(--blood-dim)", borderColor: "var(--blood)", color: "var(--blood-vivid)" }}>
                      {t.requestName || "TASK"}
                    </span>
                  </TD>
                  <TD><span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{t.description || "—"}</span></TD>
                  <TD><span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{t.createdAt}</span></TD>
                  <TD><StatusBadge kind={stateToKind(t.state)} /></TD>
                  <TD>
                    {t.state === "completed" ? (
                      <Btn size="sm" variant="ghost" onClick={() => viewResult(t.id)}>VIEW</Btn>
                    ) : "—"}
                  </TD>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Result viewer */}
      {result && (
        <div className="rounded p-4" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)" }}>
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] font-bold" style={{ color: "var(--blood-vivid)" }}>
              TASK RESULT — {result.id.slice(0, 8)}
            </span>
            <Btn size="sm" variant="ghost" onClick={() => setResult(null)}>✕</Btn>
          </div>
          {result.output && (
            <pre className="font-mono text-[11px] whitespace-pre-wrap rounded p-3 mb-2"
              style={{ background: "#000", border: "1px solid var(--border)", color: "#a0e4a0", maxHeight: 240, overflowY: "auto" }}>
              {result.output}
            </pre>
          )}
          {result.err && (
            <pre className="font-mono text-[11px] whitespace-pre-wrap rounded p-3"
              style={{ background: "#000", border: "1px solid var(--blood)", color: "var(--blood-vivid)", maxHeight: 120, overflowY: "auto" }}>
              {result.err}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
