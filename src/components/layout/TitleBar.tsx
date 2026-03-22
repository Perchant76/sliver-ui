import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useUIStore } from "../../store/ui";
import { useSessionStore } from "../../store/sessions";
import { useBeaconStore } from "../../store/beacons";

export default function TitleBar() {
  const { connection, setConnection, addToast, addConsoleLine } = useUIStore();
  const sessionCount = useSessionStore((s) => s.sessions.filter((x) => !x.isDead).length);
  const beaconCount  = useBeaconStore((s) => s.beacons.filter((x) => !x.isDead).length);

  async function handleDisconnect() {
    try {
      await invoke("disconnect_from_server");
      setConnection({ connected: false });
      addToast("Disconnected from server", "warn");
      addConsoleLine("[~] Disconnected from server", "warn");
    } catch (e) {
      addToast(`Disconnect error: ${e}`, "error");
    }
  }

  function handleMinimize() { getCurrentWindow().minimize(); }
  function handleMaximize() { getCurrentWindow().toggleMaximize(); }
  function handleClose()    { getCurrentWindow().close(); }

  return (
    <div
      data-tauri-drag-region
      className="flex items-center h-[52px] px-4 flex-shrink-0 select-none"
      style={{
        background: "var(--bg-secondary)",
        borderBottom: "1px solid var(--blood)",
        boxShadow: "0 0 20px rgba(139,0,0,0.3)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 mr-6">
        <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
          <circle cx="18" cy="18" r="17" stroke="#8B0000" strokeWidth="1.5" fill="#050607"/>
          <circle cx="18" cy="18" r="12" stroke="#C41E3A" strokeWidth="0.8" fill="none" opacity="0.5"/>
          <line x1="18" y1="4"  x2="18" y2="11" stroke="#DC143C" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="18" y1="25" x2="18" y2="32" stroke="#DC143C" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="4"  y1="18" x2="11" y2="18" stroke="#DC143C" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="25" y1="18" x2="32" y2="18" stroke="#DC143C" strokeWidth="1.5" strokeLinecap="round"/>
          <circle cx="18" cy="18" r="3.5" fill="#DC143C" opacity="0.9"/>
          <circle cx="18" cy="18" r="1.5" fill="#FF1744"/>
        </svg>
        <span
          className="font-mono font-bold text-lg tracking-[4px] uppercase"
          style={{ color: "var(--blood-vivid)", animation: "glitch 6s ease-in-out infinite" }}
        >
          SLIVER
        </span>
      </div>

      {/* Connection status */}
      <div className="flex items-center gap-4 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
        {connection.connected ? (
          <>
            <span className="flex items-center gap-1.5" style={{ color: "var(--green)" }}>
              <PulseDot color="var(--green)" />
              {connection.host}:{connection.port}
            </span>
            <span style={{ color: "var(--border-bright)" }}>|</span>
            <span>{connection.operator}</span>
            {connection.version && (
              <>
                <span style={{ color: "var(--border-bright)" }}>|</span>
                <span>{connection.version}</span>
              </>
            )}
          </>
        ) : (
          <span style={{ color: "var(--text-muted)" }}>NOT CONNECTED</span>
        )}
      </div>

      {/* Right side badges */}
      <div className="ml-auto flex items-center gap-2">
        {connection.connected && (
          <>
            <Badge color="green">{sessionCount} SESSION{sessionCount !== 1 ? "S" : ""}</Badge>
            <Badge color="amber">{beaconCount} BEACON{beaconCount !== 1 ? "S" : ""}</Badge>
            <button
              onClick={handleDisconnect}
              className="font-mono text-[10px] px-3 py-1 rounded border transition-all cursor-pointer"
              style={{
                background: "rgba(139,0,0,0.2)",
                borderColor: "var(--blood)",
                color: "var(--blood-vivid)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "var(--blood)";
                (e.currentTarget as HTMLButtonElement).style.color = "white";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "rgba(139,0,0,0.2)";
                (e.currentTarget as HTMLButtonElement).style.color = "var(--blood-vivid)";
              }}
            >
              DISCONNECT
            </button>
          </>
        )}

        {/* Window controls (custom titlebar) */}
        <div className="flex items-center gap-1 ml-2">
          {[
            { fn: handleMinimize, label: "−", color: "#F59E0B" },
            { fn: handleMaximize, label: "□", color: "#22c55e" },
            { fn: handleClose,    label: "×", color: "#DC143C" },
          ].map(({ fn, label, color }) => (
            <button
              key={label}
              onClick={fn}
              className="w-[22px] h-[22px] rounded-full flex items-center justify-center font-mono text-[11px] font-bold transition-all cursor-pointer"
              style={{ background: color + "33", color, border: `1px solid ${color}66` }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = color + "88")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = color + "33")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PulseDot({ color }: { color: string }) {
  return (
    <span
      className="inline-block w-[7px] h-[7px] rounded-full"
      style={{ background: color, animation: "pulse-dot 2s ease-in-out infinite", boxShadow: `0 0 8px ${color}` }}
    />
  );
}

function Badge({ children, color }: { children: React.ReactNode; color: "green" | "amber" | "red" }) {
  const styles = {
    green: { bg: "rgba(34,197,94,0.1)",  border: "rgba(34,197,94,0.4)",  text: "#22c55e" },
    amber: { bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.4)", text: "#F59E0B" },
    red:   { bg: "rgba(139,0,0,0.2)",   border: "rgba(196,30,58,0.5)",  text: "#DC143C" },
  }[color];
  return (
    <span
      className="font-mono text-[10px] px-2 py-0.5 rounded border tracking-wide"
      style={{ background: styles.bg, borderColor: styles.border, color: styles.text }}
    >
      {children}
    </span>
  );
}
