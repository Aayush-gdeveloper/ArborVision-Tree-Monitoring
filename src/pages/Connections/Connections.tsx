import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertCircle, CheckCircle2, Cloud, Cpu, Database,
  FolderOpen, MapPin, Radio, RefreshCw, Server, ShieldAlert, Video, XCircle,
} from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./Connections.css";

type ConnectionStatus = "CONNECTED" | "WARNING" | "OFFLINE" | "NOT_CONFIGURED";
type Connection = {
  id: string;
  name: string;
  endpoint: string;
  status: ConnectionStatus;
  latency_ms: number | null;
  detail: string;
};
type ConnectionPayload = { checked_at_utc: string; connections: Connection[] };

const icons: Record<string, typeof Database> = {
  database: Database,
  "ai-model": Cpu,
  video: Video,
  gpx: MapPin,
  storage: FolderOpen,
  wind: Cloud,
  "camera-network": Radio,
};

function Connections() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selected, setSelected] = useState<Connection | null>(null);
  const [filter, setFilter] = useState<"ALL" | ConnectionStatus>("ALL");
  const [refreshing, setRefreshing] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshConnections = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/system/connections`, { cache: "no-store" });
      if (!response.ok) throw new Error(`Health check failed (${response.status})`);
      const payload = await response.json() as ConnectionPayload;
      setConnections(payload.connections);
      setCheckedAt(payload.checked_at_utc);
      setSelected((current) => current ? payload.connections.find((item) => item.id === current.id) || null : null);
    } catch (checkError) {
      setError(checkError instanceof Error ? checkError.message : "Unable to check service status.");
      setConnections([]);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialCheck = window.setTimeout(() => void refreshConnections(), 0);
    const timer = window.setInterval(() => void refreshConnections(), 30000);
    return () => { window.clearTimeout(initialCheck); window.clearInterval(timer); };
  }, [refreshConnections]);

  const counts = useMemo(() => ({
    connected: connections.filter((item) => item.status === "CONNECTED").length,
    warning: connections.filter((item) => item.status === "WARNING").length,
    offline: connections.filter((item) => item.status === "OFFLINE").length,
    notConfigured: connections.filter((item) => item.status === "NOT_CONFIGURED").length,
  }), [connections]);
  const visible = filter === "ALL" ? connections : connections.filter((item) => item.status === filter);
  const measured = connections.filter((item) => item.latency_ms !== null).map((item) => item.latency_ms as number);
  const averageLatency = measured.length ? Math.round(measured.reduce((sum, value) => sum + value, 0) / measured.length) : null;
  const overall = error ? "API UNAVAILABLE" : counts.offline ? "SERVICE ISSUE" : counts.warning ? "PARTIAL" : counts.notConfigured ? "SETUP NEEDED" : "ALL CHECKS HEALTHY";

  return (
    <section className="connections-page">
      <div className="connections-header">
        <div>
          <div className="connections-eyebrow">INFRASTRUCTURE / LIVE SERVICE CHECKS</div>
          <h1>Connections</h1>
          <p>Measured checks for the services configured in this ArborVision installation.</p>
        </div>
        <div className="connections-header-actions">
          <div className={`network-state ${error ? "connection-state-offline" : ""}`}><span />{overall}</div>
          <button className="connections-refresh" type="button" onClick={() => void refreshConnections()} disabled={refreshing}>
            <RefreshCw size={13} className={refreshing ? "refresh-spin" : ""} />
            {refreshing ? "CHECKING" : "CHECK CONNECTIONS"}
          </button>
        </div>
      </div>

      {error && <div className="connections-error"><AlertCircle size={15} />{error}</div>}

      <div className="connections-summary">
        <Summary icon={<CheckCircle2 size={16} />} value={counts.connected} label="CONNECTED" tone="connected" />
        <Summary icon={<AlertCircle size={16} />} value={counts.warning} label="NEEDS ATTENTION" tone="warning" />
        <Summary icon={<XCircle size={16} />} value={counts.offline} label="OFFLINE" tone="offline" />
        <Summary icon={<ShieldAlert size={16} />} value={counts.notConfigured} label="NOT CONFIGURED" tone="" />
      </div>

      <div className="network-health">
        <div className="network-health-left">
          <div className="network-health-icon"><Activity size={18} /></div>
          <div><span>OVERALL SERVICE HEALTH</span><strong>{overall}</strong></div>
        </div>
        <div className="health-metrics">
          <div><span>MEAN CHECK TIME</span><strong>{averageLatency === null ? "—" : `${averageLatency} ms`}</strong></div>
          <div><span>LAST CHECK</span><strong>{checkedAt ? new Date(checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}</strong></div>
          <div><span>AUTO REFRESH</span><strong>30 SEC</strong></div>
        </div>
      </div>

      <div className="connections-toolbar">
        <div><div className="connections-toolbar-kicker">SERVICE REGISTRY</div><h2>Configured Services</h2></div>
        <div className="connection-filters">
          {(["ALL", "CONNECTED", "WARNING", "OFFLINE", "NOT_CONFIGURED"] as const).map((status) => (
            <button key={status} type="button" className={filter === status ? "connection-filter-active" : ""} onClick={() => setFilter(status)}>{status === "NOT_CONFIGURED" ? "NOT CONFIGURED" : status}</button>
          ))}
        </div>
      </div>

      <div className="connections-grid">
        {refreshing && connections.length === 0 && <div className="connections-empty">Checking configured services…</div>}
        {!refreshing && !error && visible.map((connection) => {
          const Icon = icons[connection.id] || Server;
          return (
            <button className={`connection-card status-card-${connection.status.toLowerCase()}`} key={connection.id} type="button" onClick={() => setSelected(connection)}>
              <div className="connection-card-top">
                <div className="connection-icon"><Icon size={18} /></div>
                <div className={`connection-status status-${connection.status.toLowerCase()}`}><span />{connection.status.replaceAll("_", " ")}</div>
              </div>
              <div className="connection-card-content">
                <div className="connection-type">{connection.id.replaceAll("-", " ").toUpperCase()}</div>
                <h3>{connection.name}</h3>
                <p>{connection.detail}</p>
              </div>
              <div className="connection-data"><div><span>CHECK TIME</span><strong>{connection.latency_ms === null ? "—" : `${connection.latency_ms} ms`}</strong></div><div><span>ENDPOINT</span><strong title={connection.endpoint}>{connection.endpoint}</strong></div></div>
            </button>
          );
        })}
      </div>

      {selected && <div className="connection-detail-overlay" onClick={() => setSelected(null)}>
        <aside className="connection-detail-drawer" onClick={(event) => event.stopPropagation()}>
          <div className="drawer-header"><div><span>LIVE SERVICE CHECK</span><h2>{selected.name}</h2></div><button type="button" aria-label="Close details" onClick={() => setSelected(null)}>×</button></div>
          <div className={`drawer-connection-status drawer-status-${selected.status.toLowerCase()}`}>
            {selected.status === "CONNECTED" ? <CheckCircle2 size={16} /> : selected.status === "NOT_CONFIGURED" ? <ShieldAlert size={16} /> : <XCircle size={16} />}
            <div><span>MEASURED STATUS</span><strong>{selected.status.replaceAll("_", " ")}</strong></div>
          </div>
          <div className="drawer-connection-details">
            <div><span>CHECK TARGET</span><strong>{selected.endpoint}</strong></div>
            <div><span>CHECK TIME</span><strong>{selected.latency_ms === null ? "Not measured" : `${selected.latency_ms} ms`}</strong></div>
            <div><span>DETAIL</span><strong>{selected.detail}</strong></div>
          </div>
          <p className="connection-disclaimer">Statuses come from live local checks. No uptime history or camera feed is reported unless that service is actually configured.</p>
          <button className="configure-button" type="button" onClick={() => setSelected(null)}>CLOSE</button>
        </aside>
      </div>}
    </section>
  );
}

function Summary({ icon, value, label, tone }: { icon: React.ReactNode; value: number; label: string; tone: string }) {
  return <div className="connection-summary-card"><div className={`summary-symbol ${tone}`}>{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div>;
}

export default Connections;

