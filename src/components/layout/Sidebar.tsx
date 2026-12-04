import { useEffect, useState } from "react";
import { getAlerts, getHealth } from "../../services/api";
import "./Sidebar.css";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [systemOnline, setSystemOnline] = useState<boolean | null>(null);
  const [alertCount, setAlertCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const [health, alerts] = await Promise.all([getHealth(), getAlerts()]);
        if (active) {
          setSystemOnline(health.status === "ONLINE" && health.database === "CONNECTED");
          setAlertCount(alerts.length);
        }
      } catch {
        if (active) setSystemOnline(false);
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const navigation = [
    {
      section: "OPERATIONS",
      items: [
        { id: "dashboard", label: "Dashboard", icon: "▦" },
        { id: "live", label: "Live Tracking", icon: "◉" },
        { id: "map", label: "Tree Map", icon: "⌖" },
        { id: "area-survey", label: "Area Survey", icon: "◎" },
        { id: "database", label: "Database", icon: "▤" },
        { id: "alerts", label: "Alerts", icon: "△" },
      ],
    },
    {
      section: "SYSTEM",
      items: [
        { id: "control", label: "System Control", icon: "⚙" },
        { id: "environment", label: "Environment", icon: "◌" },
        { id: "connections", label: "Connections", icon: "⌘" },
      ],
    },
  ];

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>

      {/* Brand */}
      <div className="sidebar-brand">

        <img
          src="/assets/logo/arborvision-logo.png"
          alt="ArborVision"
        />

        {!collapsed && (
          <div className="sidebar-brand-text">
            <div>
              ARBOR<span>VISION</span>
            </div>

            <small>
              MUNICIPAL SAFETY NETWORK
            </small>
          </div>
        )}

      </div>


      {/* Navigation */}
      <nav className="sidebar-navigation">

        {navigation.map((group) => (
          <div className="nav-group" key={group.section}>

            {!collapsed && (
              <div className="nav-section-title">
                {group.section}
              </div>
            )}

            {group.items.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${
                  activePage === item.id ? "active" : ""
                }`}
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
              >

                <span className="nav-icon">
                  {item.icon}
                </span>

                {!collapsed && (
                  <>
                    <span className="nav-label">
                      {item.label}
                    </span>

                    {item.id === "alerts" && alertCount !== null && alertCount > 0 && (
                      <span className="nav-badge">
                        {alertCount}
                      </span>
                    )}
                  </>
                )}

              </button>
            ))}

          </div>
        ))}

      </nav>


      {/* Bottom */}
      <div className="sidebar-bottom">

        {!collapsed && (
          <button
            className="support-link"
            onClick={() => onNavigate("support")}
          >
            <span>?</span>
            Support Center
          </button>
        )}

        <div className={`network-status ${systemOnline === false ? "network-status-offline" : ""}`}>

          <span className="network-dot" />

          {!collapsed && (
            <div>
              <strong>{systemOnline === null ? "CHECKING SYSTEM" : systemOnline ? "API + DATABASE ONLINE" : "SERVICE ISSUE"}</strong>
              <small>{systemOnline === null ? "Checking service health" : systemOnline ? "Live health check passed" : "Open Connections for details"}</small>
            </div>
          )}

        </div>

        <button
          className="collapse-button"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? "→" : "←"}
        </button>

      </div>

    </aside>
  );
}

export default Sidebar;

