import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, MapPin, RefreshCw, TreePine } from "lucide-react";
import { getAreas, getAreaTrees, type Area, type Tree } from "../../services/api";
import "./AreaSurvey.css";

interface AreaSurveyProps {
  onOpenMap: () => void;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

function normalize(value?: string | null) {
  return (value || "UNKNOWN").replaceAll("_", " ").trim().toUpperCase();
}

function AreaSurvey({ onOpenMap }: AreaSurveyProps) {
  const [areas, setAreas] = useState<Area[]>([]);
  const [trees, setTrees] = useState<Tree[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const selectedArea = areas.find((area) => area.area_id === selectedAreaId);

  const loadData = useCallback(async (quiet = false) => {
    try {
      const loadedAreas = await getAreas();
      if (quiet) setRefreshing(true);
      const areaId = loadedAreas.some((area) => area.area_id === selectedAreaId)
        ? selectedAreaId
        : loadedAreas[0]?.area_id || "";
      const loadedTrees = areaId ? await getAreaTrees(areaId) : [];
      setAreas(loadedAreas);
      setSelectedAreaId(areaId);
      setTrees(loadedTrees);
      setLastUpdated(new Date());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load area survey data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedAreaId]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadData(), 0);
    const timer = window.setInterval(() => void loadData(true), 15_000);
    return () => { window.clearTimeout(initialLoad); window.clearInterval(timer); };
  }, [loadData]);

  const stats = useMemo(() => {
    const conditions = new Map<string, number>();
    let healthy = 0;
    let critical = 0;
    let high = 0;
    let review = 0;
    let low = 0;
    for (const tree of trees) {
      const condition = normalize(tree.condition);
      conditions.set(condition, (conditions.get(condition) || 0) + 1);
      const risk = normalize(tree.risk_level);
      if (condition.includes("HEALTHY") || risk === "LOW") healthy += 1;
      if (risk === "CRITICAL") critical += 1;
      else if (risk === "HIGH") high += 1;
      else if (risk === "REVIEW" || risk === "MEDIUM") review += 1;
      else if (risk === "LOW") low += 1;
    }
    return { conditions: [...conditions].sort((a, b) => b[1] - a[1]), healthy, critical, high, review, low };
  }, [trees]);

  const visibleTrees = useMemo(() => [...trees]
    .filter((tree) => {
      const risk = normalize(tree.risk_level);
      if (filter === "PRIORITY") return risk === "HIGH" || risk === "CRITICAL";
      if (filter === "REVIEW") return risk === "REVIEW" || risk === "MEDIUM";
      if (filter === "HEALTHY") return normalize(tree.condition).includes("HEALTHY");
      return true;
    })
    .sort((a, b) => {
      const order: Record<string, number> = { CRITICAL: 0, HIGH: 1, REVIEW: 2, MEDIUM: 2, LOW: 3 };
      return (order[normalize(a.risk_level)] ?? 4) - (order[normalize(b.risk_level)] ?? 4);
    }), [trees, filter]);

  const handleAreaChange = (areaId: string) => {
    setLoading(true);
    setSelectedAreaId(areaId);
    setFilter("ALL");
  };

  return (
    <section className="area-survey-page">
      <header className="area-survey-header">
        <div>
          <div className="area-survey-eyebrow">FIELD OPERATIONS / AREA INTELLIGENCE</div>
          <h1>Area Survey</h1>
          <p>Review tree health, risk priorities and recorded tree types before your team visits a survey area.</p>
        </div>
        <div className="area-survey-live"><span /> LIVE DATABASE <small>Updates every 15 seconds</small></div>
      </header>

      <div className="area-survey-toolbar">
        <label htmlFor="survey-area">SURVEY AREA</label>
        <select id="survey-area" value={selectedAreaId} onChange={(event) => handleAreaChange(event.target.value)} disabled={areas.length === 0}>
          {areas.length === 0 && <option value="">No areas available</option>}
          {areas.map((area) => <option key={area.area_id} value={area.area_id}>{area.area_name}</option>)}
        </select>
        <span className="area-survey-id">{selectedArea?.area_id || "Connect to the API to load areas"}</span>
        <button type="button" className="area-survey-map-button" onClick={onOpenMap}><MapPin size={15} /> OPEN TREE MAP</button>
        <button type="button" className="area-survey-refresh" onClick={() => void loadData(true)} disabled={refreshing} aria-label="Refresh area data"><RefreshCw size={15} className={refreshing ? "area-survey-spinning" : ""} /> REFRESH</button>
      </div>

      {error && <div className="area-survey-error"><AlertTriangle size={16} /> API DATA COULD NOT BE REFRESHED <span>{error}</span></div>}

      <div className="area-survey-stats">
        <article><TreePine /><strong>{loading ? "—" : trees.length.toLocaleString()}</strong><span>RECORDED TREES</span></article>
        <article className="survey-healthy"><CheckCircle2 /><strong>{loading ? "—" : stats.healthy.toLocaleString()}</strong><span>HEALTHY / LOW RISK</span></article>
        <article className="survey-priority"><AlertTriangle /><strong>{loading ? "—" : (stats.high + stats.critical).toLocaleString()}</strong><span>HIGH / CRITICAL</span></article>
        <article className="survey-review"><Clock3 /><strong>{loading ? "—" : stats.review.toLocaleString()}</strong><span>REVIEW REQUIRED</span></article>
      </div>

      <div className="area-survey-main-grid">
        <section className="area-survey-panel condition-panel">
          <div className="area-survey-panel-heading"><div><span>AREA CONDITION PROFILE</span><h2>{selectedArea?.area_name || "Survey area"}</h2></div><small>{trees.length} records</small></div>
          {stats.conditions.length ? <div className="condition-breakdown">
            {stats.conditions.map(([condition, count]) => <div className="condition-row" key={condition}>
              <div className="condition-row-label"><span>{condition}</span><strong>{count}</strong></div>
              <div className="condition-bar"><span style={{ width: `${trees.length ? (count / trees.length) * 100 : 0}%` }} /></div>
            </div>)}
          </div> : <div className="area-survey-empty">{loading ? "Loading area records…" : "No tree records are available for this area."}</div>}
          <div className="species-note"><strong>Species inventory</strong><span>Species names are not included in the current API records. The condition categories above reflect the actual detection labels.</span></div>
        </section>

        <section className="area-survey-panel priority-panel">
          <div className="area-survey-panel-heading"><div><span>FIELD TEAM PRIORITIES</span><h2>Trees needing attention</h2></div><b>{stats.high + stats.critical}</b></div>
          {stats.high + stats.critical > 0 ? <div className="priority-list">
            {trees.filter((tree) => ["HIGH", "CRITICAL"].includes(normalize(tree.risk_level))).slice(0, 6).map((tree) => <div className="priority-item" key={tree.tree_id}>
              <span className={`survey-risk-dot ${normalize(tree.risk_level).toLowerCase()}`} />
              <div><strong>{tree.tree_id}</strong><small>{normalize(tree.condition)} · Track {tree.track_id ?? "—"}</small></div>
              <b>{normalize(tree.risk_level)}</b>
            </div>)}
          </div> : <div className="area-survey-empty">No high or critical trees in the current records.</div>}
          <div className="priority-footnote">Use the GPS coordinates in the tree register and verify each site in person.</div>
        </section>
      </div>

      <section className="area-survey-panel tree-register-panel">
        <div className="area-survey-panel-heading tree-register-heading">
          <div><span>LIVE AREA REGISTER</span><h2>Tree records for {selectedArea?.area_name || "this area"}</h2></div>
          <div className="tree-register-controls">
            <label htmlFor="survey-filter">SHOW</label>
            <select id="survey-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="ALL">All records</option><option value="PRIORITY">High / critical</option><option value="REVIEW">Review</option><option value="HEALTHY">Healthy condition</option>
            </select>
            <small>{visibleTrees.length} shown · Updated {lastUpdated ? lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</small>
          </div>
        </div>
        <div className="area-survey-table-wrap">
          <table className="area-survey-table">
            <thead><tr><th>TREE ID</th><th>TYPE</th><th>DETECTED CONDITION</th><th>RISK</th><th>GPS LOCATION</th><th>LAST RECORD</th></tr></thead>
            <tbody>
              {visibleTrees.map((tree) => <tr key={tree.tree_id}>
                <td><strong>{tree.tree_id}</strong></td>
                <td>{tree.species || "Not recorded"}</td>
                <td>{normalize(tree.condition)}</td>
                <td><span className={`survey-risk-pill ${normalize(tree.risk_level).toLowerCase()}`}>{normalize(tree.risk_level)}</span></td>
                <td>{Number.isFinite(tree.latitude) && Number.isFinite(tree.longitude) ? `${tree.latitude.toFixed(5)}, ${tree.longitude.toFixed(5)}` : "GPS unavailable"}</td>
                <td>{formatDate(tree.source_date)}</td>
              </tr>)}
              {!loading && visibleTrees.length === 0 && <tr><td className="survey-empty-cell" colSpan={6}>No records match this view.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="area-survey-footer"><span className="area-survey-footer-dot" /> Showing live tree and risk records from the ArborVision API{lastUpdated && <span>Last sync {formatDate(lastUpdated.toISOString())}</span>}</footer>
    </section>
  );
}

export default AreaSurvey;

