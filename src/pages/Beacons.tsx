import { useEffect } from "react";
import { Radio } from "lucide-react";
import { useBeaconStore } from "../store/beacons";
import { useBeaconActions } from "../hooks/useBeacon";
import { useUIStore } from "../store/ui";
import { PageHeader, StatCard, Card, CardHeader, StatusBadge, Btn, TH, TD, PerchantFooter } from "../components/common/StatusDot";

export default function Beacons() {
  const { beacons } = useBeaconStore();
  const { refresh, killBeacon } = useBeaconActions();
  const { connection, addToast } = useUIStore();

  useEffect(() => {
    if (connection.connected) refresh();
  }, [connection.connected, refresh]);

  const active = beacons.filter((b) => !b.isDead);

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader
        icon={<Radio size={20} />}
        title="BEACONS"
        subtitle="Asynchronous beacon implants with task queuing"
        actions={<Btn size="sm" variant="ghost" onClick={refresh}>⟳ REFRESH</Btn>}
      />

      <div className="grid grid-cols-4 gap-3">
        <StatCard value={active.length}        label="Active Beacons" color="amber" />
        <StatCard value={beacons.reduce((a, b) => a + (b.tasksCount - b.tasksCountCompleted), 0)} label="Pending Tasks" />
        <StatCard value={beacons.reduce((a, b) => a + b.tasksCountCompleted, 0)} label="Completed Tasks" color="green" />
        <StatCard value={active.length > 0 ? Math.round(active.reduce((a, b) => a + b.interval, 0) / active.length) + "s" : "—"} label="Avg Interval" />
      </div>

      <Card>
        <CardHeader
          title="BEACON IMPLANTS"
          actions={
            <span className="font-mono text-[10px] px-2 py-0.5 rounded border" style={{ background: "rgba(245,158,11,0.1)", borderColor: "rgba(245,158,11,0.4)", color: "#F59E0B" }}>
              {active.length} ACTIVE
            </span>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {["ID", "NAME", "OS/ARCH", "HOSTNAME", "USER", "INTERVAL/JITTER", "NEXT CHECK-IN", "PENDING", "STATUS", "ACTIONS"].map((h) => <TH key={h}>{h}</TH>)}
              </tr>
            </thead>
            <tbody>
              {beacons.length === 0 ? (
                <tr><td colSpan={10} className="py-12 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
                  {connection.connected ? "No beacons — waiting for callbacks" : "Not connected to server"}
                </td></tr>
              ) : beacons.map((b) => (
                <tr key={b.id} className="cursor-pointer" onMouseEnter={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "var(--bg-hover)")} onMouseLeave={(e) => ((e.currentTarget as HTMLTableRowElement).style.background = "transparent")}>
                  <TD><span style={{ color: "var(--blood-vivid)" }}>{b.id.slice(0, 8)}</span></TD>
                  <TD>{b.name}</TD>
                  <TD><span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{b.os}/{b.arch}</span></TD>
                  <TD>{b.hostname}</TD>
                  <TD><span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{b.username}</span></TD>
                  <TD><span style={{ color: "#F59E0B" }}>{b.interval}s / {b.jitter}s</span></TD>
                  <TD><span style={{ color: "#22c55e" }}>{b.nextCheckin}</span></TD>
                  <TD>
                    {b.tasksCount - b.tasksCountCompleted > 0 ? (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded border" style={{ background: "rgba(245,158,11,0.1)", borderColor: "rgba(245,158,11,0.4)", color: "#F59E0B" }}>
                        {b.tasksCount - b.tasksCountCompleted} PENDING
                      </span>
                    ) : "—"}
                  </TD>
                  <TD><StatusBadge kind={b.isDead ? "dead" : "alive"} /></TD>
                  <TD>
                    <div className="flex gap-1">
                      <Btn size="sm" variant="ghost" onClick={() => addToast(`Task queue for ${b.id.slice(0,8)}`, "info")}>TASKS</Btn>
                      <Btn size="sm" variant="danger" onClick={() => killBeacon(b.id)}>KILL</Btn>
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
