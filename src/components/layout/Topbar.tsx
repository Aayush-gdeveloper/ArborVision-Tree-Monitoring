import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { getHealth } from "../../services/api";
import "./Topbar.css";

interface TopbarProps {
  activePage: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

const pageTitles: Record<string, string> = {
  dashboard: "Dashboard",
  live: "Live Tracking",
  map: "Tree Map",
  database: "Tree Database",
  alerts: "Alerts Center",
  control: "System Control",
  environment: "Environmental Conditions",
  connections: "System Connections",
  support: "Support Center",
};

function Topbar({ activePage, theme, onToggleTheme }: TopbarProps) {
  const [serviceHealth, setServiceHealth] = useState<{ api: string; database: string }>({ api: "CHECKING", database: "CHECKING" });

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const health = await getHealth();
        if (active) setServiceHealth({ api: health.status, database: health.database });
      } catch {
        if (active) setServiceHealth({ api: "OFFLINE", database: "UNKNOWN" });
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const healthy = serviceHealth.api === "ONLINE" && serviceHealth.database === "CONNECTED";
  return (
    <header className="topbar">

      <div className="topbar-left">

        <div className="breadcrumb">
          CONTROL CENTER
          <span>/</span>
          <strong>
            {pageTitles[activePage] || "Dashboard"}
          </strong>
        </div>

      </div>


      <div className="topbar-right">

        <div className="topbar-time">
          <span>LOCAL TIME</span>
          <strong>
            {new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </strong>
        </div>


        <div className="topbar-divider" />


        <div className="topbar-system">

          <span className={`topbar-online-dot ${healthy ? "" : "topbar-offline-dot"}`} />

          <div>
            <strong>{healthy ? "API + DATABASE ONLINE" : serviceHealth.api === "CHECKING" ? "CHECKING SERVICES" : "SERVICE ISSUE"}</strong>
            <span>API {serviceHealth.api} · DB {serviceHealth.database}</span>
          </div>

        </div>

        <button
            className="theme-toggle"
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
            <span>{theme === "light" ? "DARK THEME" : "LIGHT THEME"}</span>
        </button>


        <div className="operator">

          <div className="operator-avatar">
            OP
          </div>

          <div className="operator-info">
            <strong>CONTROL OPERATOR</strong>
            <span>Municipal Safety Dept.</span>
          </div>

          <span className="operator-arrow">
            ▾
          </span>

        </div>

      </div>

    </header>
  );
}

export default Topbar;

