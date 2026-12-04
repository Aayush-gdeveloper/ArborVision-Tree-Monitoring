import { useState } from "react";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

import Dashboard from "../../pages/Dashboard/Dashboard";
import LiveTracking from "../../pages/LiveTracking/LiveTracking";
import TreeMap from "../../pages/Map/TreeMap";
import AreaSurvey from "../../pages/AreaSurvey/AreaSurvey";
import Database from "../../pages/Database/Database";
import Alerts from "../../pages/Alerts/Alerts";
import SystemControl from "../../pages/SystemControl/SystemControl";
import Environment from "../../pages/Environment/Environment";
import Connections from "../../pages/Connections/Connections";
import Support from "../../pages/Support/Support";

import "./ControlRoomLayout.css";
import "../../styles/light-theme.css";
import "../../styles/green-readable.css";
import "../../styles/animations.css";

function ControlRoomLayout() {
  const [activePage, setActivePage] =
    useState("dashboard");

  const [theme, setTheme] = useState<"light" | "dark">(() =>
    window.localStorage.getItem("arborvision-theme") === "dark" ? "dark" : "light"
  );

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Dashboard />;

      case "live":
        return <LiveTracking />;

      case "map":
        return <TreeMap />;

      case "area-survey":
        return <AreaSurvey onOpenMap={() => setActivePage("map")} />;

      case "database":
        return <Database />;

      case "alerts":
        return <Alerts />;

      case "control":
        return <SystemControl />;

      case "environment":
        return <Environment />;

      case "connections":
        return <Connections />;

      case "support":
        return <Support />;

      default:
        return <Dashboard />;
    }
  };

  return (
    <div className={`control-room${theme === "light" ? " map-light" : ""}`}>

      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <div className="control-main">

        <Topbar
          activePage={activePage}
          theme={theme}
          onToggleTheme={() => {
            const nextTheme = theme === "light" ? "dark" : "light";
            window.localStorage.setItem("arborvision-theme", nextTheme);
            setTheme(nextTheme);
          }}
        />

        <main className="control-content">
          {renderPage()}
        </main>

      </div>

    </div>
  );
}

export default ControlRoomLayout;

