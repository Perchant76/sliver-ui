import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { sendNotification } from "@tauri-apps/plugin-notification";
import { useSessionStore, Session } from "../store/sessions";
import { useBeaconStore, Beacon } from "../store/beacons";
import { useUIStore } from "../store/ui";

interface SessionsUpdatedPayload {
  sessions: Session[];
  newIds: string[];
  deadIds: string[];
}

interface BeaconsUpdatedPayload {
  beacons: Beacon[];
  newIds: string[];
}

interface NewSessionPayload {
  id: string;
  name: string;
  hostname: string;
  os: string;
}

/**
 * Subscribe to all Tauri backend events:
 *  - sessions:updated  — full session list diff
 *  - session:new       — single new session arrived
 *  - session:dead      — single session died
 *  - beacons:updated   — full beacon list diff
 *  - generate:progress — implant compile progress
 *  - transfer:progress — upload/download progress
 */
export function useSliverEvents() {
  const { setSessions, removeSession } = useSessionStore();
  const { setBeacons } = useBeaconStore();
  const { addToast, addConsoleLine } = useUIStore();

  useEffect(() => {
    const unlisten: Array<() => void> = [];

    // ── Sessions updated ─────────────────────────────────────────
    listen<SessionsUpdatedPayload>("sessions:updated", (event) => {
      setSessions(event.payload.sessions);

      for (const id of event.payload.deadIds) {
        removeSession(id);
        addConsoleLine(`[!] Session ${id} marked DEAD`, "warn");
      }
    }).then((fn) => unlisten.push(fn));

    // ── New session ───────────────────────────────────────────────
    listen<NewSessionPayload>("session:new", (event) => {
      const { id, name, hostname, os } = event.payload;
      addToast(`New session: ${name} @ ${hostname} (${os})`, "success");
      addConsoleLine(`[+] New session: ${id} — ${name} @ ${hostname}`, "success");

      sendNotification({
        title: "New Sliver Session",
        body: `${name} checked in from ${hostname} (${os})`,
      }).catch(() => {/* notifications may be disabled */});
    }).then((fn) => unlisten.push(fn));

    // ── Session dead ──────────────────────────────────────────────
    listen<{ id: string; name: string }>("session:dead", (event) => {
      addToast(`Session lost: ${event.payload.id}`, "warn");
      addConsoleLine(`[!] Session ${event.payload.id} DEAD`, "warn");
    }).then((fn) => unlisten.push(fn));

    // ── Beacons updated ───────────────────────────────────────────
    listen<BeaconsUpdatedPayload>("beacons:updated", (event) => {
      setBeacons(event.payload.beacons);

      for (const id of event.payload.newIds) {
        const b = event.payload.beacons.find((x) => x.id === id);
        if (b) {
          addToast(`New beacon: ${b.name} @ ${b.hostname}`, "success");
          addConsoleLine(`[+] New beacon: ${id} — ${b.name}`, "success");
        }
      }
    }).then((fn) => unlisten.push(fn));

    // ── Generate progress ─────────────────────────────────────────
    listen<string>("generate:progress", (event) => {
      addConsoleLine(`[~] ${event.payload}`, "cmd");
    }).then((fn) => unlisten.push(fn));

    // ── Transfer progress ─────────────────────────────────────────
    listen<{ id: string; path: string; bytes: number; total: number; done: boolean }>(
      "transfer:progress",
      (event) => {
        const p = event.payload;
        const pct = Math.round((p.bytes / p.total) * 100);
        addConsoleLine(
          p.done
            ? `[+] Transfer complete: ${p.path}`
            : `[~] Transfer ${p.path}: ${pct}%`,
          p.done ? "success" : "cmd",
        );
      },
    ).then((fn) => unlisten.push(fn));

    return () => {
      unlisten.forEach((fn) => fn());
    };
  }, [setSessions, setBeacons, removeSession, addToast, addConsoleLine]);
}
