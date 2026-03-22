import { create } from "zustand";

export interface Session {
  id: string;
  name: string;
  hostname: string;
  username: string;
  uid: string;
  gid: string;
  os: string;
  arch: string;
  transport: string;
  remoteAddress: string;
  pid: number;
  filename: string;
  lastCheckin: string;
  activeC2: string;
  version: string;
  reconnectInterval: number;
  locale: string;
  firstContact: string;
  isDead: boolean;
}

interface SessionState {
  sessions: Session[];
  selectedId: string | null;
  loading: boolean;
  setSessions: (sessions: Session[]) => void;
  upsertSession: (session: Session) => void;
  removeSession: (id: string) => void;
  setSelected: (id: string | null) => void;
  setLoading: (v: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  sessions: [],
  selectedId: null,
  loading: false,

  setSessions: (sessions) => set({ sessions }),

  upsertSession: (session) =>
    set((state) => {
      const idx = state.sessions.findIndex((s) => s.id === session.id);
      if (idx >= 0) {
        const next = [...state.sessions];
        next[idx] = session;
        return { sessions: next };
      }
      return { sessions: [session, ...state.sessions] };
    }),

  removeSession: (id) =>
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),

  setSelected: (id) => set({ selectedId: id }),
  setLoading: (v) => set({ loading: v }),
}));
