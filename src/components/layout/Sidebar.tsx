import {
  Monitor, Radio, Box, Wifi, Package, Globe, Star, Users, Settings,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { useUIStore, Page } from "../../store/ui";
import { useSessionStore } from "../../store/sessions";
import { useBeaconStore } from "../../store/beacons";

interface NavItem {
  id: Page;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  section: string;
}

const NAV: NavItem[] = [
  { id: "sessions",  label: "Sessions",  icon: Monitor,  section: "OPERATIONS" },
  { id: "beacons",   label: "Beacons",   icon: Radio,    section: "OPERATIONS" },
  { id: "generate",  label: "Generate",  icon: Box,      section: "PAYLOADS"   },
  { id: "listeners", label: "Listeners", icon: Wifi,     section: "PAYLOADS"   },
  { id: "loot",      label: "Loot",      icon: Package,  section: "DATA"       },
  { id: "websites",  label: "Websites",  icon: Globe,    section: "DATA"       },
  { id: "armory",    label: "Armory",    icon: Star,     section: "TOOLS"      },
  { id: "operators", label: "Operators", icon: Users,    section: "TOOLS"      },
  { id: "settings",  label: "Settings",  icon: Settings, section: "CONFIG"     },
];

export default function Sidebar() {
  const { currentPage, setPage, sidebarCollapsed, toggleSidebar } = useUIStore();
  const aliveSessions = useSessionStore((s) => s.sessions.filter((x) => !x.isDead).length);
  const activeBeacons = useBeaconStore((s)  => s.beacons.filter((x) => !x.isDead).length);

  const counts: Partial<Record<Page, number>> = {
    sessions:  aliveSessions || undefined,
    beacons:   activeBeacons || undefined,
  };

  const sections = [...new Set(NAV.map((n) => n.section))];

  return (
    <nav
      className="flex flex-col flex-shrink-0 transition-all duration-200 overflow-hidden"
      style={{
        width: sidebarCollapsed ? 52 : 200,
        background: "var(--bg-secondary)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {sections.map((section) => (
        <div key={section} className="py-1" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
          {!sidebarCollapsed && (
            <div
              className="font-mono text-[9px] tracking-[2px] uppercase px-4 pt-2 pb-1"
              style={{ color: "var(--text-muted)" }}
            >
              {section}
            </div>
          )}
          {NAV.filter((n) => n.section === section).map((item) => {
            const active = currentPage === item.id;
            const count  = counts[item.id];
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 transition-all duration-150 cursor-pointer border-l-2 text-left"
                style={{
                  borderLeftColor: active ? "var(--blood-vivid)" : "transparent",
                  background: active ? "rgba(139,0,0,0.15)" : "transparent",
                  boxShadow: active ? "inset 0 0 20px rgba(139,0,0,0.08)" : "none",
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLButtonElement).style.background = "var(--bg-hover)";
                    (e.currentTarget as HTMLButtonElement).style.borderLeftColor = "var(--blood)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                    (e.currentTarget as HTMLButtonElement).style.borderLeftColor = "transparent";
                  }
                }}
              >
                <item.icon
                  size={16}
                  className="flex-shrink-0"
                  style={{ color: active ? "var(--blood-vivid)" : "var(--text-secondary)" }}
                />
                {!sidebarCollapsed && (
                  <>
                    <span
                      className="text-[13px] font-medium whitespace-nowrap"
                      style={{ color: active ? "var(--text-primary)" : "var(--text-secondary)" }}
                    >
                      {item.label}
                    </span>
                    {count !== undefined && (
                      <span
                        className="ml-auto font-mono text-[10px] px-1.5 py-0.5 rounded border"
                        style={{
                          background: "var(--blood-dim)",
                          borderColor: "var(--blood)",
                          color: "var(--blood-vivid)",
                        }}
                      >
                        {count}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      ))}

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="mt-auto flex items-center gap-2 px-4 py-3 transition-colors cursor-pointer"
        style={{ color: "var(--text-muted)", borderTop: "1px solid var(--border-subtle)" }}
        onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-primary)")}
        onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)")}
      >
        {sidebarCollapsed ? <ChevronRight size={14} /> : (
          <>
            <ChevronLeft size={14} />
            <span className="text-xs">Collapse</span>
          </>
        )}
      </button>
    </nav>
  );
}
