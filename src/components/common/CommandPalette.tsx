import { useState, useEffect, useRef } from "react";
import { useSessionStore } from "../../store/sessions";
import { useBeaconStore } from "../../store/beacons";
import { useUIStore, Page } from "../../store/ui";

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  category: string;
  action: () => void;
}

export default function CommandPalette() {
  const [open, setOpen]   = useState(false);
  const [query, setQuery] = useState("");
  const [sel, setSel]     = useState(0);
  const inputRef          = useRef<HTMLInputElement>(null);

  const sessions  = useSessionStore((s) => s.sessions);
  const beacons   = useBeaconStore((s)  => s.beacons);
  const { setPage, setSelected } = useUIStore() as { setPage: (p: Page) => void; setSelected?: unknown };
  const setSessionSelected = useSessionStore((s) => s.setSelected);

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery("");
        setSel(0);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  // Build items
  const navItems: PaletteItem[] = (
    ["sessions", "beacons", "generate", "listeners", "loot", "websites", "armory", "operators", "settings"] as Page[]
  ).map((p) => ({
    id: `nav-${p}`,
    label: p.charAt(0).toUpperCase() + p.slice(1),
    category: "Navigate",
    action: () => { setPage(p); setOpen(false); },
  }));

  const sessionItems: PaletteItem[] = sessions.map((s) => ({
    id: `session-${s.id}`,
    label: s.name,
    sublabel: `${s.hostname} · ${s.os}/${s.arch} · ${s.remoteAddress}`,
    category: "Sessions",
    action: () => {
      setPage("sessions");
      setSessionSelected(s.id);
      setOpen(false);
    },
  }));

  const beaconItems: PaletteItem[] = beacons.map((b) => ({
    id: `beacon-${b.id}`,
    label: b.name,
    sublabel: `${b.hostname} · ${b.interval}s interval`,
    category: "Beacons",
    action: () => {
      setPage("beacons");
      setOpen(false);
    },
  }));

  const allItems = [...navItems, ...sessionItems, ...beaconItems];
  const filtered = query
    ? allItems.filter(
        (i) =>
          i.label.toLowerCase().includes(query.toLowerCase()) ||
          i.sublabel?.toLowerCase().includes(query.toLowerCase()) ||
          i.category.toLowerCase().includes(query.toLowerCase()),
      )
    : allItems;

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, filtered.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    if (e.key === "Enter" && filtered[sel]) { filtered[sel].action(); }
  }

  if (!open) return null;

  const grouped = filtered.reduce<Record<string, PaletteItem[]>>((acc, item) => {
    (acc[item.category] ??= []).push(item);
    return acc;
  }, {});

  let idx = 0;

  return (
    <div
      className="fixed inset-0 z-[500] flex items-start justify-center pt-[15vh]"
      style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={() => setOpen(false)}
    >
      <div
        className="w-[560px] rounded-lg overflow-hidden"
        style={{ background: "var(--bg-panel)", border: "1px solid var(--blood)", boxShadow: "0 0 60px rgba(139,0,0,0.4)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ color: "var(--text-muted)", flexShrink: 0 }}>
            <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSel(0); }}
            onKeyDown={handleKey}
            placeholder="Jump to session, beacon, or page…"
            className="flex-1 bg-transparent border-none outline-none font-mono text-[13px]"
            style={{ color: "var(--text-primary)" }}
          />
          <span
            className="font-mono text-[10px] px-1.5 py-0.5 rounded border"
            style={{ background: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-muted)" }}
          >
            ESC
          </span>
        </div>

        {/* Results */}
        <div className="max-h-[400px] overflow-y-auto py-1">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <div
                className="px-4 py-1.5 font-mono text-[9px] font-bold tracking-[2px] uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                {category}
              </div>
              {items.map((item) => {
                const i = idx++;
                const isSelected = i === sel;
                return (
                  <button
                    key={item.id}
                    onClick={item.action}
                    onMouseEnter={() => setSel(i)}
                    className="w-full text-left px-4 py-2.5 flex items-center gap-3 cursor-pointer transition-colors"
                    style={{
                      background: isSelected ? "rgba(139,0,0,0.2)" : "transparent",
                      borderLeft: `2px solid ${isSelected ? "var(--blood-vivid)" : "transparent"}`,
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-[13px] truncate" style={{ color: isSelected ? "var(--text-primary)" : "var(--text-secondary)" }}>
                        {item.label}
                      </div>
                      {item.sublabel && (
                        <div className="font-mono text-[10px] truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                          {item.sublabel}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <span className="font-mono text-[10px] flex-shrink-0" style={{ color: "var(--blood-vivid)" }}>
                        ENTER ↵
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="py-10 text-center font-mono text-[12px]" style={{ color: "var(--text-muted)" }}>
              No results for "{query}"
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-4 py-2 flex items-center gap-4 font-mono text-[10px]"
          style={{ borderTop: "1px solid var(--border)", color: "var(--text-muted)" }}
        >
          <span><span style={{ color: "var(--blood-vivid)" }}>↑↓</span> Navigate</span>
          <span><span style={{ color: "var(--blood-vivid)" }}>↵</span> Select</span>
          <span><span style={{ color: "var(--blood-vivid)" }}>Esc</span> Close</span>
          <span className="ml-auto">{filtered.length} results</span>
        </div>
      </div>
    </div>
  );
}
