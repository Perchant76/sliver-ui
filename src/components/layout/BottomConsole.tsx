import { useRef, useEffect, useState, KeyboardEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { ChevronDown, ChevronUp, Trash2, Terminal } from "lucide-react";
import { useUIStore } from "../../store/ui";

const CLS_COLOR: Record<string, string> = {
  success: "#22c55e",
  warn:    "#F59E0B",
  error:   "#DC143C",
  cmd:     "#a78bfa",
  info:    "#9A9DA6",
  "":      "#9A9DA6",
};

export default function BottomConsole() {
  const { consoleLines, consoleCollapsed, toggleConsole, clearConsole, addConsoleLine, connection } =
    useUIStore();
  const [cmd, setCmd] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new lines
  useEffect(() => {
    if (bodyRef.current && !consoleCollapsed) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [consoleLines, consoleCollapsed]);

  async function handleCmd(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || !cmd.trim()) return;
    const line = cmd.trim();
    setCmd("");
    addConsoleLine(`> ${line}`, "cmd");

    if (!connection.connected) {
      addConsoleLine("[!] Not connected to server", "warn");
      return;
    }

    // Raw passthrough to the Rust CLI bridge if available
    try {
      const result = await invoke<string>("execute_raw_console_command", { cmd: line });
      if (result) addConsoleLine(result, "");
    } catch (err) {
      addConsoleLine(`[!] ${err}`, "error");
    }
  }

  return (
    <div
      className="flex flex-col flex-shrink-0 transition-all duration-200"
      style={{
        height: consoleCollapsed ? 32 : 180,
        background: "var(--bg-secondary)",
        borderTop: "1px solid var(--blood)",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-4 py-1.5 flex-shrink-0 cursor-pointer select-none"
        style={{ borderBottom: consoleCollapsed ? "none" : "1px solid var(--border-subtle)" }}
        onClick={toggleConsole}
      >
        <span
          className="w-[7px] h-[7px] rounded-full"
          style={{
            background: "var(--blood-vivid)",
            animation: "pulse-dot 1.5s ease-in-out infinite",
            boxShadow: "0 0 8px var(--blood-vivid)",
          }}
        />
        <Terminal size={11} style={{ color: "var(--blood-vivid)" }} />
        <span
          className="font-mono text-[11px] tracking-[2px] uppercase"
          style={{ color: "var(--blood-vivid)" }}
        >
          CONSOLE
        </span>
        <span className="ml-auto" style={{ color: "var(--text-muted)" }}>
          {consoleCollapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); clearConsole(); }}
          className="p-0.5 rounded transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--blood-vivid)")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)")}
          title="Clear console"
        >
          <Trash2 size={11} />
        </button>
      </div>

      {/* Log body */}
      {!consoleCollapsed && (
        <>
          <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 py-1">
            {consoleLines.map((line) => (
              <div key={line.id} className="font-mono text-[11px] leading-[1.7]" style={{ color: CLS_COLOR[line.cls] ?? "#9A9DA6" }}>
                {line.text}
              </div>
            ))}
          </div>
          <div
            className="flex items-center gap-2 px-4 py-1.5 flex-shrink-0"
            style={{ borderTop: "1px solid var(--border-subtle)" }}
          >
            <span className="font-mono text-[11px]" style={{ color: "var(--blood-vivid)" }}>
              sliver {">"}
            </span>
            <input
              className="flex-1 bg-transparent border-none outline-none font-mono text-[11px]"
              style={{ color: "var(--text-primary)" }}
              placeholder="Enter sliver command…"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              onKeyDown={handleCmd}
            />
          </div>
        </>
      )}
    </div>
  );
}
