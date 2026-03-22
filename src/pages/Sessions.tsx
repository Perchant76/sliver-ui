import { useState, useEffect } from "react";
import { Monitor } from "lucide-react";
import { Session, useSessionStore } from "../store/sessions";
import { useSessionActions } from "../hooks/useSession";
import { useUIStore } from "../store/ui";
import SessionTable from "../components/sessions/SessionTable";
import SessionDetail from "../components/sessions/SessionDetail";
import { StatCard, PageHeader, PerchantFooter } from "../components/common/StatusDot";

export default function Sessions() {
  const { sessions, setSelected } = useSessionStore();
  const { refresh } = useSessionActions();
  const { connection } = useUIStore();
  const [selected, setSelectedSession] = useState<Session | null>(null);

  // Initial fetch on mount / connection change
  useEffect(() => {
    if (connection.connected) refresh();
  }, [connection.connected, refresh]);

  function handleSelect(s: Session) {
    setSelected(s.id);
    setSelectedSession(s);
  }

  function handleClose() {
    setSelected(null);
    setSelectedSession(null);
  }

  const alive = sessions.filter((s) => !s.isDead);
  const dead  = sessions.filter((s) => s.isDead);
  const win   = sessions.filter((s) => s.os === "windows" && !s.isDead);
  const linux = sessions.filter((s) => s.os === "linux"   && !s.isDead);

  return (
    <div className="flex flex-col min-h-full p-6 gap-5">
      <PageHeader
        icon={<Monitor size={20} />}
        title="SESSIONS"
        subtitle="Active interactive sessions — click any row to interact"
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 flex-shrink-0">
        <StatCard value={alive.length} label="Active Sessions" color="green" />
        <StatCard value={win.length}   label="Windows Hosts" />
        <StatCard value={linux.length} label="Linux Hosts" />
        <StatCard value={dead.length}  label="Dead Sessions" color={dead.length > 0 ? "red" : "default"} />
      </div>

      {/* Table */}
      <div className="flex-1">
        <SessionTable onSelect={handleSelect} />
      </div>

      <PerchantFooter />

      {/* Slide-in detail panel */}
      {selected && <SessionDetail session={selected} onClose={handleClose} />}
    </div>
  );
}
