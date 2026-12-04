import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, LocateFixed, MapPin, Minus, Plus, RefreshCw, TreePine, Wind, X } from "lucide-react";
import { getAreas, getAreaTrees, type Area, type Tree } from "../../services/api";
import "./TreeMap.css";

type MapTree = Tree & { area_name: string };

const TILE_SIZE = 256;

function projectCoordinates(longitude: number, latitude: number, zoom: number) {
  const worldSize = TILE_SIZE * (2 ** zoom);
  const latitudeRadians = Math.max(-85.05112878, Math.min(85.05112878, latitude)) * Math.PI / 180;
  return {
    x: (longitude + 180) / 360 * worldSize,
    y: (1 - Math.log(Math.tan(latitudeRadians) + 1 / Math.cos(latitudeRadians)) / Math.PI) / 2 * worldSize,
  };
}

function TreeMap() {
  const [trees, setTrees] = useState<MapTree[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState("all");
  const [selectedTree, setSelectedTree] = useState<MapTree | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [windLayer, setWindLayer] = useState(false);
  const [zoom, setZoom] = useState(14);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = mapContainerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setViewport({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadMapData() {
      setLoading(true);
      setError(null);
      try {
        const areas = await getAreas();
        if (active) setAreas(areas);
        const data = await Promise.all(areas.map(async (area) => ({
          areaName: area.area_name,
          trees: await getAreaTrees(area.area_id),
        })));
        if (active) {
          setTrees(data.flatMap(({ areaName, trees: areaTrees }) =>
            areaTrees
              .filter((tree) => Number.isFinite(tree.latitude) && Number.isFinite(tree.longitude))
              .map((tree) => ({ ...tree, area_name: areaName }))
          ));
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not connect to the ArborVision API.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadMapData();
    return () => { active = false; };
  }, [refreshKey]);

  const visibleTrees = useMemo(
    () => selectedAreaId === "all" ? trees : trees.filter((tree) => tree.area_id === selectedAreaId),
    [selectedAreaId, trees],
  );

  const bounds = useMemo(() => {
    if (visibleTrees.length === 0) return null;
    const latitudes = visibleTrees.map((tree) => tree.latitude);
    const longitudes = visibleTrees.map((tree) => tree.longitude);
    const latRange = Math.max(...latitudes) - Math.min(...latitudes) || 0.001;
    const lonRange = Math.max(...longitudes) - Math.min(...longitudes) || 0.001;
    return {
      minLat: Math.min(...latitudes) - latRange * 0.08,
      maxLat: Math.max(...latitudes) + latRange * 0.08,
      minLon: Math.min(...longitudes) - lonRange * 0.08,
      maxLon: Math.max(...longitudes) + lonRange * 0.08,
    };
  }, [visibleTrees]);

  const riskCounts = visibleTrees.reduce((counts, tree) => {
    const risk = tree.risk_level.toUpperCase();
    if (risk === "HIGH" || risk === "CRITICAL") counts.alerts += 1;
    if (risk === "REVIEW") counts.review += 1;
    return counts;
  }, { alerts: 0, review: 0 });

  const windReadings = visibleTrees.filter((tree) => Number.isFinite(tree.wind_speed_kmh));
  const meanWind = windReadings.length
    ? windReadings.reduce((sum, tree) => sum + (tree.wind_speed_kmh ?? 0), 0) / windReadings.length
    : null;
  const peakGust = windReadings.reduce<number | null>((peak, tree) =>
    tree.wind_gust_kmh == null ? peak : Math.max(peak ?? 0, tree.wind_gust_kmh), null);
  const latestWind = [...windReadings].sort((a, b) =>
    (b.wind_observation_time_utc ?? "").localeCompare(a.wind_observation_time_utc ?? ""))[0];

  const mapGeometry = useMemo(() => {
    if (!bounds || viewport.width === 0 || viewport.height === 0) return null;
    const center = projectCoordinates(
      (bounds.minLon + bounds.maxLon) / 2,
      (bounds.minLat + bounds.maxLat) / 2,
      zoom,
    );
    const left = center.x - viewport.width / 2;
    const top = center.y - viewport.height / 2;
    const firstTileX = Math.floor(left / TILE_SIZE);
    const lastTileX = Math.floor((left + viewport.width) / TILE_SIZE);
    const firstTileY = Math.floor(top / TILE_SIZE);
    const lastTileY = Math.floor((top + viewport.height) / TILE_SIZE);
    const tileCount = 2 ** zoom;
    const tiles = [];
    for (let y = firstTileY; y <= lastTileY; y += 1) {
      if (y < 0 || y >= tileCount) continue;
      for (let x = firstTileX; x <= lastTileX; x += 1) {
        const wrappedX = ((x % tileCount) + tileCount) % tileCount;
        tiles.push({
          key: `${zoom}-${wrappedX}-${y}`,
          url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${y}.png`,
          left: x * TILE_SIZE - left,
          top: y * TILE_SIZE - top,
        });
      }
    }
    const markers = visibleTrees.map((tree) => {
      const point = projectCoordinates(tree.longitude, tree.latitude, zoom);
      return { tree, left: point.x - left, top: point.y - top };
    });
    return { tiles, markers };
  }, [bounds, visibleTrees, viewport, zoom]);

  const recenter = () => setZoom(selectedAreaId === "all" ? 14 : 16);

  const handleAreaChange = (areaId: string) => {
    setSelectedAreaId(areaId);
    setSelectedTree(null);
    setZoom(areaId === "all" ? 14 : 16);
  };

  const markerClass = (risk: string) => {
    const normalized = risk.toLowerCase();
    return ["low", "medium", "high", "critical", "review"].includes(normalized) ? normalized : "unknown";
  };

  return (
    <section className="tree-map-page">
      <header className="tree-map-header">
        <div>
          <div className="tree-map-eyebrow">GEOSPATIAL OPERATIONS / TREE ASSETS</div>
          <h1>Tree Map</h1>
          <p>Explore the project’s real tree records by their recorded GPS coordinates.</p>
        </div>
        <div className="tree-map-header-actions">
          <label className="tree-map-area-picker">AREA
            <select value={selectedAreaId} onChange={(event) => handleAreaChange(event.target.value)}>
              <option value="all">All survey areas</option>
              {areas.map((area) => <option value={area.area_id} key={area.area_id}>{area.area_name}</option>)}
            </select>
          </label>
          <div className="tree-map-connection"><span /> API CONNECTED</div>
        </div>
      </header>

      <div className="tree-map-summary">
        <div><TreePine size={17} /><strong>{visibleTrees.length.toLocaleString()}</strong><span>MAPPED TREES</span></div>
        <div><MapPin size={16} /><strong>{selectedAreaId === "all" ? areas.length : 1}</strong><span>AREAS</span></div>
        <div><AlertTriangle size={16} /><strong>{riskCounts.alerts}</strong><span>HIGH / CRITICAL</span></div>
        <div><span className="map-review-dot" /><strong>{riskCounts.review}</strong><span>REVIEW</span></div>
        <button type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>
          <RefreshCw size={14} className={loading ? "map-refreshing" : ""} /> REFRESH
        </button>
      </div>

      <div className="tree-map-layout">
        <div className="tree-map-canvas" ref={mapContainerRef}>
          <div className="tree-map-canvas-label"><LocateFixed size={14} /> TREE LOCATIONS</div>
          {loading && <div className="tree-map-message">Connecting to ArborVision…</div>}
          {!loading && error && <div className="tree-map-message tree-map-error">API CONNECTION FAILED <span>{error}</span></div>}
          {!loading && !error && visibleTrees.length === 0 && <div className="tree-map-message">No geolocated tree records found in this area.</div>}
          {!loading && !error && visibleTrees.length > 0 && mapGeometry && (
            <>
              <div className="tree-map-tiles" aria-hidden="true">
                {mapGeometry.tiles.map((tile) => <img key={tile.key} src={tile.url} alt="" draggable={false} style={{ left: tile.left, top: tile.top }} />)}
              </div>
              <div className="tree-map-markers">
                {mapGeometry.markers.map(({ tree, left, top }) => {
                  const selected = selectedTree?.tree_id === tree.tree_id;
                  return <button key={tree.tree_id} type="button" className={`tree-map-marker marker-${markerClass(tree.risk_level)}${selected ? " selected" : ""}${windLayer ? " with-wind" : ""}`} style={{ left, top }} onClick={() => setSelectedTree(tree)} aria-label={`${tree.tree_id}, ${tree.risk_level} risk${tree.wind_speed_kmh == null ? "" : `, wind ${tree.wind_speed_kmh} kilometres per hour`}`} title={`${tree.tree_id} · ${tree.risk_level}${tree.wind_speed_kmh == null ? "" : ` · Wind ${tree.wind_speed_kmh} km/h`}`}><span />{windLayer && tree.wind_speed_kmh != null && <i style={{ transform: `rotate(${tree.wind_direction_degrees ?? 0}deg)` }}>↑</i>}</button>;
                })}
              </div>
            </>
          )}
          {!loading && !error && visibleTrees.length > 0 && (
            <div className="tree-map-controls" aria-label="Map controls">
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((current) => Math.min(18, current + 1))}><Plus size={16} /></button>
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((current) => Math.max(11, current - 1))}><Minus size={16} /></button>
              <button type="button" aria-label="Reset map view" onClick={recenter}><LocateFixed size={15} /></button>
            </div>
          )}
          <div className="tree-map-map-actions">
            <button type="button" className={`tree-map-wind-toggle${windLayer ? " active" : ""}`} onClick={() => setWindLayer((enabled) => !enabled)} aria-pressed={windLayer}><Wind size={14} /> {windLayer ? "WIND LAYER ON" : "SHOW WIND"}</button>
            <div className="tree-map-legend"><span className="legend-low" /> LOW <span className="legend-review" /> REVIEW <span className="legend-high" /> HIGH / CRITICAL{windLayer && <> <span className="legend-wind">↑</span> WIND DIRECTION</>}</div>
          </div>
          <a className="tree-map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
        </div>

        <aside className="tree-map-side-panel">
          <div className="tree-map-side-heading">{selectedTree ? "SELECTED TREE" : "AREA WIND & HAZARD"}</div>
          {selectedTree ? (
            <div className="tree-map-tree-detail">
              <button className="tree-map-clear" type="button" onClick={() => setSelectedTree(null)} aria-label="Clear selected tree"><X size={14} /></button>
              <strong>{selectedTree.tree_id}</strong>
              <span>{selectedTree.area_name}</span>
              <div className={`tree-map-risk risk-${markerClass(selectedTree.risk_level)}`}>{selectedTree.risk_level} RISK</div>
              <dl>
                <div><dt>CONDITION</dt><dd>{selectedTree.condition.replaceAll("_", " ")}</dd></div>
                <div><dt>STATUS</dt><dd>{selectedTree.record_status}</dd></div>
                <div><dt>LATITUDE</dt><dd>{selectedTree.latitude.toFixed(6)}</dd></div>
                <div><dt>LONGITUDE</dt><dd>{selectedTree.longitude.toFixed(6)}</dd></div>
                <div><dt>GPS</dt><dd>{selectedTree.coordinate_status}</dd></div>
              </dl>
            </div>
          ) : (
            <div className="tree-map-area-list">
              {areas.filter((area) => selectedAreaId === "all" || area.area_id === selectedAreaId).map((area) => {
                const areaTrees = trees.filter((tree) => tree.area_id === area.area_id);
                const areaWind = areaTrees.filter((tree) => Number.isFinite(tree.wind_speed_kmh));
                const areaMean = areaWind.length ? areaWind.reduce((sum, tree) => sum + (tree.wind_speed_kmh ?? 0), 0) / areaWind.length : null;
                const areaGust = areaWind.reduce<number | null>((peak, tree) => tree.wind_gust_kmh == null ? peak : Math.max(peak ?? 0, tree.wind_gust_kmh), null);
                const areaHigh = areaTrees.filter((tree) => ["HIGH", "CRITICAL"].includes(tree.risk_level.toUpperCase())).length;
                return <section className="tree-map-area-card" key={area.area_id}>
                  <div className="area-card-title"><MapPin size={14} /><span><strong>{area.area_name}</strong><small>{area.area_id}</small></span><b>{areaTrees.length}</b></div>
                  <div className="area-card-metrics"><div><span>TREES</span><strong>{areaTrees.length}</strong></div><div><span>HIGH / CRITICAL</span><strong>{areaHigh}</strong></div></div>
                  <div className="area-wind-reading"><Wind size={15} /><span><strong>{areaMean == null ? "No recorded wind" : `${areaMean.toFixed(1)} km/h`}</strong><small>{areaWind.length} tree-linked readings{areaGust == null ? "" : ` · peak gust ${areaGust.toFixed(1)} km/h`}</small></span></div>
                </section>;
              })}
              {!loading && !error && trees.length > 0 && <p>Wind values come from the latest records saved with each tree. They may be historical, not live weather.</p>}
              {!loading && !error && trees.length === 0 && <p>No tree or wind records are available for this area.</p>}
            </div>
          )}
          <div className="tree-map-source"><span /> TREE DATA FROM API{!selectedTree && <small>{windReadings.length} wind readings · mean {meanWind == null ? "—" : `${meanWind.toFixed(1)} km/h`}{peakGust == null ? "" : ` · peak gust ${peakGust.toFixed(1)} km/h`}{latestWind?.wind_observation_time_utc ? ` · observed ${new Date(latestWind.wind_observation_time_utc).toLocaleDateString()}` : ""}</small>}</div>
        </aside>
      </div>
    </section>
  );
}

export default TreeMap;

