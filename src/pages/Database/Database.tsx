import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  MapPin,
  Plus,
  Search,
  TreePine,
  X,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";

import { createTreeRecord, getAreas, getAreaTrees, type Area, type Tree } from "../../services/api";

import "./Database.css";


type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "REVIEW" | "UNKNOWN";

type TreeRecord = {
  id: string;
  condition: string;
  location: string;
  coordinates: string;
  risk: RiskLevel;
  riskScore: number | null;
  windSpeed: number | null;
  lastScan: string;
  status: "MONITORED" | "REVIEW" | "ALERT";
};

const PAGE_SIZE = 10;

function toTreeRecord(tree: Tree, areaName: string): TreeRecord {
  const riskValue = (tree.risk_level || "UNKNOWN").toUpperCase();
  const risk: RiskLevel = ["LOW", "MEDIUM", "HIGH", "CRITICAL", "REVIEW"].includes(riskValue)
    ? riskValue as RiskLevel
    : "UNKNOWN";
  const statusValue = `${tree.risk_status} ${tree.record_status}`.toUpperCase();
  const status: TreeRecord["status"] = /ALERT|CRITICAL|HIGH/.test(statusValue)
    ? "ALERT"
    : /REVIEW|MEDIUM|NOT_ASSESSED/.test(statusValue) || risk === "UNKNOWN"
      ? "REVIEW"
      : "MONITORED";

  return {
    id: tree.tree_id,
    condition: tree.condition || "Unspecified",
    location: areaName,
    coordinates: Number.isFinite(tree.latitude) && Number.isFinite(tree.longitude)
      ? `${tree.latitude.toFixed(5)}, ${tree.longitude.toFixed(5)}`
      : "—",
    risk,
    riskScore: tree.risk_score,
    windSpeed: tree.wind_speed_kmh,
    lastScan: tree.assessment_time_utc || tree.source_date || "—",
    status,
  };
}


function Database() {

  const [trees, setTrees] = useState<TreeRecord[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [search, setSearch] =
    useState("");

  const [riskFilter, setRiskFilter] =
    useState<"ALL" | RiskLevel>("ALL");

  const [selectedTree, setSelectedTree] =
    useState<TreeRecord | null>(null);

  const [showAddForm, setShowAddForm] =
    useState(false);

  useEffect(() => {
    let active = true;

    async function loadTrees(showLoading = false) {
      try {
        if (showLoading) setLoading(true);
        setLoadError(null);
        const areas = await getAreas();
        const treesByArea = await Promise.all(
          areas.map(async (area) => ({
            areaName: area.area_name,
            trees: await getAreaTrees(area.area_id),
          }))
        );
        if (active) {
          setAreas(areas);
          setTrees(treesByArea.flatMap(({ areaName, trees: areaTrees }) =>
            areaTrees.map((tree) => toTreeRecord(tree, areaName))
          ));
        }
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load tree records.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadTrees(true);
    const timer = window.setInterval(() => void loadTrees(), 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);


  const filteredTrees = useMemo(() => {

    return trees.filter((tree) => {

      const searchValue =
        search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        tree.id.toLowerCase().includes(searchValue) ||
        tree.condition.toLowerCase().includes(searchValue) ||
        tree.location.toLowerCase().includes(searchValue) ||
        tree.coordinates.toLowerCase().includes(searchValue);

      const matchesRisk =
        riskFilter === "ALL" ||
        tree.risk === riskFilter;

      return matchesSearch && matchesRisk;

    });

  }, [trees, search, riskFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredTrees.length / PAGE_SIZE));
  const visibleTrees = filteredTrees.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const riskCounts = trees.reduce((counts, tree) => {
    counts[tree.risk] += 1;
    return counts;
  }, { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0, REVIEW: 0, UNKNOWN: 0 });

  const handleAddTree = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    const formData =
      new FormData(event.currentTarget);

    try {
      await createTreeRecord({
        tree_id: formData.get("id")?.toString().trim() || undefined,
        area_id: formData.get("area_id")?.toString() || "",
        latitude: Number(formData.get("latitude")),
        longitude: Number(formData.get("longitude")),
        condition: formData.get("condition")?.toString() || "OBSERVED",
      });
      const areaTrees = await Promise.all(areas.map(async (area) => ({
        areaName: area.area_name,
        trees: await getAreaTrees(area.area_id),
      })));
      setTrees(areaTrees.flatMap(({ areaName, trees: records }) => records.map((tree) => toTreeRecord(tree, areaName))));
      setShowAddForm(false);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to add tree record.");
    }
  };

  const exportTrees = () => {
    const columns = ["tree_id", "condition", "location", "coordinates", "risk_level", "risk_score", "wind_speed_kmh", "last_assessment", "status"];
    const quote = (value: string | number | null) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = filteredTrees.map((tree) => [tree.id, tree.condition, tree.location, tree.coordinates, tree.risk, tree.riskScore, tree.windSpeed, tree.lastScan, tree.status]);
    const csv = [columns, ...rows].map((row) => row.map(quote).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "arborvision-tree-records.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };


  return (
    <section className="database-page">


      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="database-header">

        <div>

          <div className="database-eyebrow">
            ASSET MANAGEMENT / TREE REGISTRY
          </div>

          <h1>
            Tree Database
          </h1>

          <p>
            Live tree records from the project database. Risk scores are screening indicators, not certified arborist assessments.
          </p>

        </div>


        <div className="database-header-actions">

          <button
            className="database-export"
            type="button"
            onClick={exportTrees}
          >
            <Download size={14} />
            EXPORT DATA
          </button>


          <button
            className="database-add"
            type="button"
            onClick={() => setShowAddForm(true)}
          >
            <Plus size={14} />
            ADD TREE
          </button>

        </div>

      </div>


      {/* =====================================================
          SUMMARY
          ===================================================== */}

      <div className="database-summary">

        <div className="database-summary-card">

          <TreePine size={17} />

          <div>
            <strong>{trees.length.toLocaleString()}</strong>
            <span>TOTAL TREES</span>
          </div>

        </div>


        <div className="database-summary-card">

          <span className="summary-dot low" />

          <div>
            <strong>{riskCounts.LOW.toLocaleString()}</strong>
            <span>LOW RISK</span>
          </div>

        </div>


        <div className="database-summary-card">

          <span className="summary-dot medium" />

          <div>
            <strong>{(riskCounts.MEDIUM + riskCounts.REVIEW).toLocaleString()}</strong>
            <span>MEDIUM / REVIEW</span>
          </div>

        </div>


        <div className="database-summary-card">

          <span className="summary-dot high" />

          <div>
            <strong>{riskCounts.HIGH.toLocaleString()}</strong>
            <span>HIGH RISK</span>
          </div>

        </div>


        <div className="database-summary-card">

          <span className="summary-dot critical" />

          <div>
            <strong>{riskCounts.CRITICAL.toLocaleString()}</strong>
            <span>CRITICAL</span>
          </div>

        </div>

      </div>


      {/* =====================================================
          SEARCH + FILTER
          ===================================================== */}

      <div className="database-toolbar">

        <div className="database-search">

          <Search size={14} />

          <input
            type="text"
            placeholder="Search tree ID, species, location..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1);
            }}
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}

        </div>


        <div className="database-filter">

          <Filter size={13} />

          <select
            value={riskFilter}
            onChange={(event) => {
              setRiskFilter(
                event.target.value as
                | "ALL"
                | RiskLevel
              )
              setPage(1);
            }}
          >

            <option value="ALL">
              ALL RISK LEVELS
            </option>

            <option value="LOW">
              LOW
            </option>

            <option value="MEDIUM">
              MEDIUM
            </option>

            <option value="REVIEW">
              REVIEW
            </option>

            <option value="HIGH">
              HIGH
            </option>

            <option value="CRITICAL">
              CRITICAL
            </option>

          </select>

          <ChevronDown size={12} />

        </div>


        <div className="database-result-count">

          SHOWING

          <strong>
            {filteredTrees.length}
          </strong>

          RECORDS

        </div>

      </div>


      {/* =====================================================
          TABLE
          ===================================================== */}

      <div className="database-panel">

        <div className="database-table-wrapper">

          <table className="database-table">

            <thead>

              <tr>

                <th>
                  TREE ID
                </th>

                <th>
                  CONDITION
                </th>

                <th>
                  LOCATION
                </th>

                <th>
                  GPS COORDINATES
                </th>

                <th>
                  RISK LEVEL
                </th>

                <th>
                  WIND
                </th>

                <th>
                  RISK SCORE
                </th>

                <th>
                  LAST SCAN
                </th>

                <th>
                  STATUS
                </th>

                <th />

              </tr>

            </thead>


            <tbody>

              {loading && (
                <tr><td colSpan={10} className="database-empty">Loading tree records…</td></tr>
              )}

              {!loading && loadError && (
                <tr><td colSpan={10} className="database-empty"><strong>Unable to load tree records</strong><span>{loadError}</span></td></tr>
              )}

              {!loading && !loadError && visibleTrees.map((tree) => (

                <tr
                  key={tree.id}
                  onClick={() =>
                    setSelectedTree(tree)
                  }
                >

                  <td>

                    <span className="database-tree-id">
                      {tree.id}
                    </span>

                  </td>


                  <td>

                    <span className="species-name">
                      {tree.condition.replaceAll("_", " ")}
                    </span>

                  </td>


                  <td>

                    <div className="database-location">

                      <MapPin size={11} />

                      {tree.location}

                    </div>

                  </td>


                  <td>

                    <span className="zone-label">
                      {tree.coordinates}
                    </span>

                  </td>


                  <td>

                    <span
                      className={`database-risk risk-${tree.risk.toLowerCase()}`}
                    >
                      <span />
                      {tree.risk}
                    </span>

                  </td>


                  <td>

                    <span className="database-confidence">
                      {tree.windSpeed == null ? "—" : `${tree.windSpeed.toFixed(1)} km/h`}
                    </span>

                  </td>


                  <td>

                    <span className="tree-height">
                      {tree.riskScore == null ? "—" : `${tree.riskScore}/100`}
                    </span>

                  </td>


                  <td>

                    <span className="last-scan">
                      {tree.lastScan}
                    </span>

                  </td>


                  <td>

                    <span
                      className={`database-status status-${tree.status.toLowerCase()}`}
                    >
                      {tree.status}
                    </span>

                  </td>


                  <td>

                    <button
                      className="database-row-button"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedTree(tree);
                      }}
                    >
                      <ChevronRight size={14} />
                    </button>

                  </td>

                </tr>

              ))}


              {!loading && !loadError && filteredTrees.length === 0 && (

                <tr>

                  <td
                    colSpan={10}
                    className="database-empty"
                  >

                    <Search size={18} />

                    <strong>
                      No trees found
                    </strong>

                    <span>
                      Try changing your search or filter.
                    </span>

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        {/* Pagination */}

        <div className="database-pagination">

          <span>
            {filteredTrees.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredTrees.length)} OF {filteredTrees.length.toLocaleString()}
          </span>


          <div>

            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft size={14} />
            </button>

            <button type="button" className="pagination-active" disabled>
              {page} / {pageCount}
            </button>

            <button
              type="button"
              aria-label="Next page"
              disabled={page >= pageCount}
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
            >
              <ChevronRight size={14} />
            </button>

          </div>

        </div>

      </div>


      {/* =====================================================
          TREE DETAIL DRAWER
          ===================================================== */}

      {selectedTree && (

        <div
          className="tree-detail-overlay"
          onClick={() => setSelectedTree(null)}
        >

          <aside
            className="tree-detail-drawer"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="drawer-header">

              <div>

                <span>
                  TREE ASSET
                </span>

                <h2>
                  {selectedTree.id}
                </h2>

              </div>


              <button
                type="button"
                onClick={() => setSelectedTree(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>

            </div>


            <div className="drawer-risk">

              <AlertTriangle size={17} />

              <div>

                <span>
                  CURRENT RISK
                </span>

                <strong>
                  {selectedTree.risk}
                </strong>

              </div>

            </div>


            <div className="drawer-details">

              <div>
                <span>CONDITION</span>
                <strong>{selectedTree.condition.replaceAll("_", " ")}</strong>
              </div>

              <div>
                <span>LOCATION</span>
                <strong>{selectedTree.location}</strong>
              </div>

              <div>
                <span>GPS COORDINATES</span>
                <strong>{selectedTree.coordinates}</strong>
              </div>

              <div>
                <span>WIND SPEED</span>
                <strong>{selectedTree.windSpeed == null ? "—" : `${selectedTree.windSpeed.toFixed(1)} km/h`}</strong>
              </div>

              <div>
                <span>SCREENING SCORE</span>
                <strong>{selectedTree.riskScore == null ? "Not assessed" : `${selectedTree.riskScore}/100`}</strong>
              </div>

              <div>
                <span>LAST ASSESSED</span>
                <strong>{selectedTree.lastScan}</strong>
              </div>

            </div>


            <div className="drawer-section">

              <div className="drawer-section-title">
                MONITORING STATUS
              </div>

              <div className="drawer-status">

                <span />

                {selectedTree.status}

              </div>

            </div>


            <button
              className="drawer-close-button"
              type="button"
              onClick={() => setSelectedTree(null)}
            >
              CLOSE RECORD
            </button>

          </aside>

        </div>

      )}


      {/* =====================================================
          ADD TREE MODAL
          ===================================================== */}

      {showAddForm && (

        <div
          className="tree-detail-overlay"
          onClick={() => setShowAddForm(false)}
        >

          <div
            className="add-tree-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="drawer-header">

              <div>

                <span>
                  ASSET MANAGEMENT
                </span>

                <h2>
                  Add Tree
                </h2>

              </div>


              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>

            </div>


            <form onSubmit={handleAddTree}>

              <label>
                TREE ID
                <input
                  name="id"
                  placeholder="TR-1025"
                />
              </label>


              <label>
                PROJECT AREA
                <select name="area_id" required defaultValue={areas[0]?.area_id}>
                  {areas.map((area) => <option key={area.area_id} value={area.area_id}>{area.area_name}</option>)}
                </select>
              </label>

              <label>
                LATITUDE
                <input name="latitude" type="number" min="-90" max="90" step="any" placeholder="19.11353" required />
              </label>

              <label>
                LONGITUDE
                <input name="longitude" type="number" min="-180" max="180" step="any" placeholder="72.90771" required />
              </label>

              <label>
                OBSERVED CONDITION
                <select name="condition" defaultValue="OBSERVED">
                  <option value="OBSERVED">Observed</option>
                  <option value="NEEDS_INSPECTION">Needs inspection</option>
                </select>
              </label>


              <button
                className="add-tree-submit"
                type="submit"
              >
                ADD TREE TO REGISTRY
              </button>

            </form>

          </div>

        </div>

      )}

    </section>
  );
}

export default Database;

