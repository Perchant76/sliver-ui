import { create } from "zustand";

export type Page =
  | "sessions"
  | "beacons"
  | "generate"
  | "listeners"
  | "loot"
  | "websites"
  | "armory"
  | "operators"
  | "settings";

export interface Toast {
  id: string;
  message: string;
  type: "info" | "success" | "warn" | "error";
}

interface ConnectionInfo {
  connected: boolean;
  host?: string;
  port?: number;
  operator?: string;
  version?: string;
}

interface UIState {
  currentPage: Page;
  sidebarCollapsed: boolean;
  consoleCollapsed: boolean;
  toasts: Toast[];
  connection: ConnectionInfo;
  consoleLines: ConsoleEntry[];
  setPage: (p: Page) => void;
  toggleSidebar: () => void;
  toggleConsole: () => void;
  addToast: (message: string, type?: Toast["type"]) => void;
  removeToast: (id: string) => void;
  setConnection: (info: ConnectionInfo) => void;
  addConsoleLine: (text: string, cls?: string) => void;
  clearConsole: () => void;
}

export interface ConsoleEntry {
  id: string;
  text: string;
  cls: "info" | "success" | "warn" | "error" | "cmd" | "";
  ts: number;
}

export const useUIStore = create<UIState>((set, get) => ({
  currentPage: "sessions",
  sidebarCollapsed: false,
  consoleCollapsed: false,
  toasts: [],
  connection: { connected: false },
  consoleLines: [
    { id: "0", text: "[*] Sliver UI ready — configure server connection in Settings", cls: "info", ts: Date.now() },
  ],

  setPage: (p) => set({ currentPage: p }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  toggleConsole: () => set((s) => ({ consoleCollapsed: !s.consoleCollapsed })),

  addToast: (message, type = "info") => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    setTimeout(() => get().removeToast(id), 4000);
  },

  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setConnection: (info) => set({ connection: info }),

  addConsoleLine: (text, cls = "") =>
    set((s) => ({
      consoleLines: [
        ...s.consoleLines.slice(-500), // keep last 500 lines
        { id: crypto.randomUUID(), text, cls: cls as ConsoleEntry["cls"], ts: Date.now() },
      ],
    })),

  clearConsole: () => set({ consoleLines: [] }),
}));
