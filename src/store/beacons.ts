import { create } from "zustand";

export interface Beacon {
  id: string;
  name: string;
  hostname: string;
  username: string;
  os: string;
  arch: string;
  transport: string;
  remoteAddress: string;
  lastCheckin: string;
  nextCheckin: string;
  interval: number;
  jitter: number;
  tasksCount: number;
  tasksCountCompleted: number;
  isDead: boolean;
}

interface BeaconState {
  beacons: Beacon[];
  selectedId: string | null;
  setBeacons: (b: Beacon[]) => void;
  upsertBeacon: (b: Beacon) => void;
  setSelected: (id: string | null) => void;
}

export const useBeaconStore = create<BeaconState>((set) => ({
  beacons: [],
  selectedId: null,
  setBeacons: (beacons) => set({ beacons }),
  upsertBeacon: (beacon) =>
    set((state) => {
      const idx = state.beacons.findIndex((b) => b.id === beacon.id);
      if (idx >= 0) {
        const next = [...state.beacons];
        next[idx] = beacon;
        return { beacons: next };
      }
      return { beacons: [beacon, ...state.beacons] };
    }),
  setSelected: (id) => set({ selectedId: id }),
}));
