import { X } from "lucide-react";
import { useUIStore, Toast } from "../../store/ui";

const ICONS: Record<Toast["type"], string> = {
  info:    "ℹ",
  success: "✓",
  warn:    "⚠",
  error:   "✕",
};

const COLORS: Record<Toast["type"], { border: string; icon: string }> = {
  info:    { border: "var(--border-bright)", icon: "#9A9DA6" },
  success: { border: "rgba(34,197,94,0.5)",  icon: "#22c55e" },
  warn:    { border: "rgba(245,158,11,0.5)", icon: "#F59E0B" },
  error:   { border: "var(--blood)",         icon: "var(--blood-vivid)" },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  return (
    <div className="fixed top-[60px] right-4 z-[300] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const c = COLORS[t.type];
        return (
          <div
            key={t.id}
            className="animate-toast-in pointer-events-auto flex items-center gap-3 px-4 py-3 rounded font-mono text-[11px] max-w-[340px]"
            style={{
              background: "var(--bg-panel)",
              border: `1px solid ${c.border}`,
              boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
              color: "var(--text-primary)",
            }}
          >
            <span style={{ color: c.icon, fontSize: 14 }}>{ICONS[t.type]}</span>
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => removeToast(t.id)}
              className="flex-shrink-0 transition-colors cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-primary)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)")}
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
