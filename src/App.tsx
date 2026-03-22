import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useSliverEvents } from "./hooks/useSliverEvents";
import { useUIStore } from "./store/ui";
import Sidebar from "./components/layout/Sidebar";
import TitleBar from "./components/layout/TitleBar";
import BottomConsole from "./components/layout/BottomConsole";
import ToastContainer from "./components/common/ToastContainer";
import CommandPalette from "./components/common/CommandPalette";
import Sessions from "./pages/Sessions";
import Beacons from "./pages/Beacons";
import Generate from "./pages/Generate";
import { Listeners } from "./pages/Listeners";
import { Loot } from "./pages/Loot";
import { Websites, Armory, Operators, Settings } from "./pages/Websites";

export default function App() {
  const { currentPage, setConnection, addConsoleLine } = useUIStore();

  useSliverEvents();

  useEffect(() => {
    invoke<{ connected: boolean; host?: string; port?: number; operator?: string }>(
      "get_connection_status",
    )
      .then((status) => {
        setConnection(status);
        if (status.connected) {
          addConsoleLine(
            `[*] Reconnected to ${status.host}:${status.port} as ${status.operator}`,
            "success",
          );
        }
      })
      .catch(() => {/* not yet connected */});
  }, [setConnection, addConsoleLine]);

  const renderPage = () => {
    switch (currentPage) {
      case "sessions":  return <Sessions />;
      case "beacons":   return <Beacons />;
      case "generate":  return <Generate />;
      case "listeners": return <Listeners />;
      case "loot":      return <Loot />;
      case "websites":  return <Websites />;
      case "armory":    return <Armory />;
      case "operators": return <Operators />;
      case "settings":  return <Settings />;
      default:          return <Sessions />;
    }
  };

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "100vh" }}>
      <ToastContainer />
      <CommandPalette />
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto">{renderPage()}</div>
        </main>
      </div>
      <BottomConsole />
    </div>
  );
}
