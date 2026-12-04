import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Cpu, Database, MapPin, RefreshCw, Server, Video, XCircle } from "lucide-react";
import { API_BASE_URL } from "../../services/api";
import "./SystemControl.css";

type ServiceStatus = "CONNECTED" | "WARNING" | "OFFLINE" | "NOT_CONFIGURED";
type Service = { id: string; name: string; endpoint: string; status: ServiceStatus; latency_ms: number | null; detail: string };
type ServiceResponse = { checked_at_utc: string; connections: Service[] };

const serviceIcons: Record<string, typeof Database> = {
  database: Database,
  "ai-model": Cpu,
  video: Video,
  gpx: MapPin,
  storage: Server,
  wind: Activity,
  "camera-network": AlertTriangle,
};

function SystemControl() {
  const [services, setServices] = useState<Service[]>([]);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/system/connections`, { cache: "no-store" });
      if (!response.ok) throw new Error(`Health check failed (${response.status})`);
      const data = await response.json() as ServiceResponse;
      setServices(data.connections);
      setCheckedAt(data.checked_at_utc);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not retrieve service health.");
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => void refresh(), 30000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [refresh]);

  const connected = services.filter((service) => service.status === "CONNECTED").length;
  const issues = services.filter((service) => service.status === "OFFLINE" || service.status === "WARNING").length;
  const mode = services.find((service) => service.id === "camera-network");
  const state = error ? "API UNAVAILABLE" : issues ? "ATTENTION REQUIRED" : services.length ? "HEALTH CHECK COMPLETE" : "CHECKING SERVICES";

  return (
    <section className="control-page">
      <div className="control-header">
        <div>
          <div className="control-eyebrow">SYSTEM ADMINISTRATION / LIVE STATUS</div>
          <h1>System Control</h1>
          <p>Live health of ArborVision’s local services and connected data sources.</p>
        </div>
        <div className="control-header-right">
          <div className="control-system-state"><span className={issues || error ? "state-dot state-dot-offline" : "state-dot"} />{state}</div>
          <button className="save-button" type="button" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw size={13} className={loading ? "refresh-spin" : ""} />{loading ? "CHECKING" : "CHECK NOW"}
          </button>
        </div>
      </div>

      {error && <div className="system-check-error"><XCircle size={15} />{error}</div>}

      <div className="control-mode-card">
        <div className="mode-icon"><Activity size={18} /></div>
        <div className="mode-information">
          <span>ANALYSIS MODE</span>
          <strong>UPLOADED VIDEO + GPX</strong>
          <small>{mode?.detail || "Live camera connections are not configured in this installation."}</small>
        </div>
        <div className="system-check-stamp">{checkedAt ? `CHECKED ${new Date(checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "AWAITING CHECK"}</div>
      </div>

      <div className="system-live-summary">
        <div><CheckCircle2 size={17} /><strong>{connected}</strong><span>CONNECTED</span></div>
        <div><AlertTriangle size={17} /><strong>{issues}</strong><span>ISSUES</span></div>
        <div><Server size={17} /><strong>{services.length}</strong><span>CHECKED SERVICES</span></div>
      </div>

      <div className="control-section-heading"><div><span>MEASURED SERVICE STATUS</span><h2>Configured Services</h2></div><small>Checks repeat every 30 seconds</small></div>
      <div className="system-service-grid">
        {loading && services.length === 0 && <div className="system-check-empty">Checking service health…</div>}
        {services.map((service) => {
          const Icon = serviceIcons[service.id] || Server;
          return <article key={service.id} className={`system-service-card service-${service.status.toLowerCase()}`}>
            <div className="system-service-heading"><div className="system-service-icon"><Icon size={17} /></div><span className={`system-service-badge badge-${service.status.toLowerCase()}`}><i />{service.status.replaceAll("_", " ")}</span></div>
            <h3>{service.name}</h3>
            <p>{service.detail}</p>
            <div className="system-service-foot"><span>{service.endpoint}</span><strong>{service.latency_ms === null ? "—" : `${service.latency_ms} ms`}</strong></div>
          </article>;
        })}
      </div>
      <p className="system-screening-note">Only services actually checked by this local installation are reported. Camera feeds and control actions are not configured here.</p>
    </section>
  );
}

export default SystemControl;

