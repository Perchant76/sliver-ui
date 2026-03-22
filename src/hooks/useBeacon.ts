import { useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useBeaconStore, Beacon } from "../store/beacons";
import { useUIStore } from "../store/ui";

export function useBeaconActions() {
  const { setBeacons } = useBeaconStore();
  const { addToast, addConsoleLine } = useUIStore();

  const refresh = useCallback(async () => {
    try {
      const beacons = await invoke<Beacon[]>("list_beacons");
      setBeacons(beacons);
    } catch (e: unknown) {
      addToast(`Beacon refresh failed: ${e}`, "error");
    }
  }, [setBeacons, addToast]);

  const killBeacon = useCallback(
    async (id: string, force = false) => {
      try {
        await invoke("kill_beacon", { id, force });
        addToast(`Beacon ${id} killed`, "warn");
        addConsoleLine(`[~] kill_beacon ${id}`, "cmd");
      } catch (e: unknown) {
        addToast(`Kill failed: ${e}`, "error");
      }
    },
    [addToast, addConsoleLine],
  );

  return { refresh, killBeacon };
}
