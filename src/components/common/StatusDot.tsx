// ─── StatusDot ────────────────────────────────────────────────────────────
interface StatusDotProps {
  alive: boolean;
  stale?: boolean;
  size?: number;
}

export function StatusDot({ alive, stale, size = 7 }: StatusDotProps) {
  const color = stale ? "#F59E0B" : alive ? "#22c55e" : "#DC143C";
  return (
    <span
      className="inline-block rounded-full flex-shrink-0"
      style={{
        width: size,
        height: size,
        background: color,
        animation: alive && !stale ? "pulse-dot 2s ease-in-out infinite" : "none",
        boxShadow: `0 0 ${size}px ${color}`,
      }}
    />
  );
}

// ─── StatusBadge ──────────────────────────────────────────────────────────
type StatusKind = "alive" | "dead" | "stale" | "pending" | "complete";
const STATUS_STYLE: Record<StatusKind, { bg: string; border: string; color: string; label: string }> = {
  alive:    { bg: "rgba(34,197,94,0.1)",   border: "rgba(34,197,94,0.3)",   color: "#22c55e", label: "ALIVE"    },
  dead:     { bg: "rgba(139,0,0,0.15)",    border: "rgba(196,30,58,0.5)",   color: "#DC143C", label: "DEAD"     },
  stale:    { bg: "rgba(245,158,11,0.1)",  border: "rgba(245,158,11,0.3)",  color: "#F59E0B", label: "STALE"    },
  pending:  { bg: "rgba(167,139,250,0.1)", border: "rgba(167,139,250,0.3)", color: "#a78bfa", label: "PENDING"  },
  complete: { bg: "rgba(34,197,94,0.1)",   border: "rgba(34,197,94,0.3)",   color: "#22c55e", label: "COMPLETE" },
};

export function StatusBadge({ kind }: { kind: StatusKind }) {
  const s = STATUS_STYLE[kind];
  return (
    <span
      className="inline-flex items-center gap-1.5 font-mono text-[10px] px-2 py-0.5 rounded border font-semibold tracking-wide uppercase"
      style={{ background: s.bg, borderColor: s.border, color: s.color }}
    >
      {(kind === "alive" || kind === "complete") && (
        <StatusDot alive size={5} />
      )}
      {s.label}
    </span>
  );
}

// ─── PageHeader ───────────────────────────────────────────────────────────
export function PageHeader({
  icon,
  title,
  subtitle,
  actions,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-5 flex-shrink-0">
      <div>
        <div className="flex items-center gap-2.5">
          <span style={{ color: "var(--blood-vivid)" }}>{icon}</span>
          <h1
            className="font-mono font-bold text-xl tracking-[2px] uppercase"
            style={{ color: "var(--text-primary)" }}
          >
            <span style={{ color: "var(--blood-vivid)" }}>{title}</span>
          </h1>
        </div>
        {subtitle && (
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-muted)" }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────
export function Card({
  children,
  className = "",
  style = {},
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`rounded overflow-hidden transition-all ${className}`}
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  actions,
}: {
  title: string;
  actions?: React.ReactNode;
}) {
  return (
    <div
      className="flex items-center justify-between px-4 py-3"
      style={{ borderBottom: "1px solid var(--border-subtle)" }}
    >
      <span className="font-mono text-[11px] font-bold tracking-[1.5px] uppercase" style={{ color: "var(--text-primary)" }}>
        {title}
      </span>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────
export function StatCard({
  value,
  label,
  color = "default",
}: {
  value: string | number;
  label: string;
  color?: "default" | "red" | "green" | "amber";
}) {
  const textColor = {
    default: "var(--text-primary)",
    red:     "var(--blood-vivid)",
    green:   "#22c55e",
    amber:   "#F59E0B",
  }[color];

  return (
    <div
      className="rounded p-4 relative overflow-hidden group"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: "var(--blood-vivid)" }}
      />
      <div
        className="font-mono font-bold text-[28px] leading-none mb-1.5"
        style={{ color: textColor, textShadow: color === "red" ? "0 0 10px rgba(220,20,60,0.3)" : "none" }}
      >
        {value}
      </div>
      <div
        className="text-[11px] font-semibold uppercase tracking-[1px]"
        style={{ color: "var(--text-muted)", fontFamily: "IBM Plex Sans, sans-serif" }}
      >
        {label}
      </div>
    </div>
  );
}

// ─── Btn ──────────────────────────────────────────────────────────────────
type BtnVariant = "primary" | "ghost" | "danger" | "success";
const BTN_STYLE: Record<BtnVariant, React.CSSProperties> = {
  primary: { background: "var(--blood)",      borderColor: "var(--blood-bright)", color: "white" },
  ghost:   { background: "transparent",       borderColor: "var(--border)",       color: "var(--text-secondary)" },
  danger:  { background: "rgba(139,0,0,0.2)", borderColor: "var(--blood)",        color: "var(--blood-vivid)" },
  success: { background: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.4)", color: "#22c55e" },
};

export function Btn({
  children,
  variant = "ghost",
  size = "md",
  onClick,
  disabled,
  title,
  className = "",
}: {
  children: React.ReactNode;
  variant?: BtnVariant;
  size?: "sm" | "md";
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  className?: string;
}) {
  const pad = size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-4 py-2 text-[13px]";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded border font-medium transition-all cursor-pointer whitespace-nowrap ${pad} ${className}`}
      style={{ ...BTN_STYLE[variant], opacity: disabled ? 0.5 : 1, fontFamily: "IBM Plex Sans, sans-serif" }}
      onMouseEnter={(e) => {
        if (!disabled) {
          const el = e.currentTarget as HTMLButtonElement;
          if (variant === "primary") el.style.boxShadow = "0 0 16px rgba(196,30,58,0.4)";
          if (variant === "ghost")   { el.style.background = "var(--bg-hover)"; el.style.borderColor = "var(--border-bright)"; el.style.color = "var(--text-primary)"; }
          if (variant === "danger")  el.style.background = "var(--blood)";
        }
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.boxShadow = "none";
        Object.assign(el.style, BTN_STYLE[variant]);
      }}
    >
      {children}
    </button>
  );
}

// ─── Table helpers ────────────────────────────────────────────────────────
export function TH({ children }: { children: React.ReactNode }) {
  return (
    <th
      className="px-3 py-2.5 text-left font-mono font-semibold text-[10px] tracking-[1.5px] uppercase whitespace-nowrap"
      style={{ background: "var(--bg-secondary)", color: "var(--text-muted)", borderBottom: "1px solid var(--blood)" }}
    >
      {children}
    </th>
  );
}

export function TD({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <td
      className={`px-3 py-2.5 font-mono text-[12px] ${className}`}
      style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
    >
      {children}
    </td>
  );
}

// ─── FormField ────────────────────────────────────────────────────────────
export function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <label
        className="block font-mono text-[10px] font-semibold tracking-[1.5px] uppercase mb-1.5"
        style={{ color: "var(--text-muted)" }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full font-mono text-[12px] rounded border px-3 py-2 outline-none transition-all ${className}`}
      style={{
        background: "var(--bg-secondary)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
      onFocus={(e) => {
        (e.target as HTMLInputElement).style.borderColor = "var(--blood-bright)";
        (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px rgba(139,0,0,0.15)";
      }}
      onBlur={(e) => {
        (e.target as HTMLInputElement).style.borderColor = "var(--border)";
        (e.target as HTMLInputElement).style.boxShadow = "none";
      }}
    />
  );
}

export function Select({
  value,
  onChange,
  children,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full font-mono text-[12px] rounded border px-3 py-2 outline-none transition-all cursor-pointer appearance-none ${className}`}
      style={{
        background: "var(--bg-secondary)",
        borderColor: "var(--border)",
        color: "var(--text-primary)",
      }}
      onFocus={(e) => ((e.target as HTMLSelectElement).style.borderColor = "var(--blood-bright)")}
      onBlur={(e) => ((e.target as HTMLSelectElement).style.borderColor = "var(--border)")}
    >
      {children}
    </select>
  );
}

// ─── Perchant footer ──────────────────────────────────────────────────────
export function PerchantFooter() {
  return (
    <div
      className="text-center py-3 font-mono text-[10px] tracking-[2px] flex-shrink-0"
      style={{
        color: "var(--blood)",
        borderTop: "1px solid var(--border-subtle)",
        background: "var(--bg-secondary)",
      }}
    >
      Made with <span style={{ color: "var(--blood-vivid)" }}>❤️</span> by Perchant
    </div>
  );
}
