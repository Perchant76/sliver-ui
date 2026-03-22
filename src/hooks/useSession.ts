import { useCallback, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useSessionStore, Session } from "../store/sessions";
import { useUIStore } from "../store/ui";

/** Fetch fresh session list from the Rust backend */
export function useSessionActions() {
  const { setSessions, setLoading } = useSessionStore();
  const { addToast, addConsoleLine } = useUIStore();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const sessions = await invoke<Session[]>("list_sessions");
      setSessions(sessions);
      addConsoleLine(`[*] Refreshed ${sessions.length} session(s)`, "info");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      addToast(`Session refresh failed: ${msg}`, "error");
      addConsoleLine(`[!] list_sessions error: ${msg}`, "error");
    } finally {
      setLoading(false);
    }
  }, [setSessions, setLoading, addToast, addConsoleLine]);

  const killSession = useCallback(
    async (id: string, force = false) => {
      try {
        await invoke("kill_session", { id, force });
        addToast(`Session ${id} killed`, "warn");
        addConsoleLine(`[~] kill_session ${id}`, "cmd");
      } catch (e: unknown) {
        addToast(`Kill failed: ${e}`, "error");
      }
    },
    [addToast, addConsoleLine],
  );

  const renameSession = useCallback(
    async (id: string, name: string) => {
      try {
        await invoke("rename_session", { id, name });
        addConsoleLine(`[~] rename ${id} → ${name}`, "cmd");
      } catch (e: unknown) {
        addToast(`Rename failed: ${e}`, "error");
      }
    },
    [addToast, addConsoleLine],
  );

  return { refresh, killSession, renameSession };
}
