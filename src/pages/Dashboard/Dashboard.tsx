import { useEffect, useState } from "react";

import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Eye,
  Gauge,
  MapPin,
  Radio,
  ShieldCheck,
  TreePine,
  Wind,
} from "lucide-react";

import {
  getDashboardSummary,
  getAreas,
  getAreaTrees,
  getAlerts,
} from "../../services/api";

import "./Dashboard.css";


/* =========================================================
   TYPES
   ========================================================= */

interface DashboardSummary {
  total_trees: number;
  total_areas: number;
  risk: {
    high: number;
    medium: number;
    low: number;
  };
  system_status: string;
}

interface Area {
  area_id: string;
  area_name: string;
  area_type: string;
  status: string;
  tree_count: number;
}

interface TreeRecord {
  tree_id: string;
  track_id?: number;
  area_id: string;
  latitude?: number;
  longitude?: number;
  coordinate_status?: string;
  condition?: string;
  record_status?: string;
  source_date?: string;

  wind_speed_kmh?: number | null;
  wind_gust_kmh?: number | null;
  wind_direction_degrees?: number | null;
  wind_source?: string | null;

  risk_score?: number | null;
  risk_level?: string;
  risk_status?: string;
}

interface AlertRecord {
  tree_id?: string;
  area_id?: string;
  condition?: string;
  latitude?: number;
  longitude?: number;
  risk_score?: number;
  risk_level?: string;
}

function formatActivityTime(value?: string) {
  if (!value) return "FIELD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true,
  }).format(date);
}


/* =========================================================
   DASHBOARD
   ========================================================= */

function Dashboard() {

  /* -------------------------------------------------------
     API STATE
     ------------------------------------------------------- */

  const [summary, setSummary] =
    useState<DashboardSummary | null>(null);

  const [areas, setAreas] =
    useState<Area[]>([]);

  const [trees, setTrees] =
    useState<TreeRecord[]>([]);

  const [alerts, setAlerts] =
    useState<AlertRecord[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);


  /* -------------------------------------------------------
     LOAD REAL ARBORVISION DATA
     ------------------------------------------------------- */

  useEffect(() => {

    let mounted = true;

    async function loadDashboard() {

      try {

        setLoading(true);
        setError(null);

        const [
          summaryData,
          areasData,
          alertsData,
        ] = await Promise.all([
          getDashboardSummary(),
          getAreas(),
          getAlerts(),
        ]);


        if (!mounted) return;


        setSummary(summaryData);


        /*
         * getAreas() returns the area array.
         */

        setAreas(areasData);


        /*
         * Load trees from the first available
         * field survey area.
         */

        if (areasData.length > 0) {

          const firstArea =
            areasData[0];

          const treeData =
            await getAreaTrees(
              firstArea.area_id
            );

          if (mounted) {
            setTrees(treeData);
          }

        }


        /*
         * Alerts
         */

        setAlerts(
          alertsData
        );


      } catch (err) {

        console.error(
          "ArborVision Dashboard API Error:",
          err
        );

        if (mounted) {

          setError(
            err instanceof Error
              ? err.message
              : "Unable to load ArborVision API data."
          );

        }

      } finally {

        if (mounted) {
          setLoading(false);
        }

      }

    }


    loadDashboard();


    return () => {
      mounted = false;
    };

  }, []);


  /* =======================================================
     DERIVED DATA
     ======================================================= */

  const totalTrees =
    summary?.total_trees ?? 0;

  const highRisk =
    summary?.risk.high ?? 0;

  const mediumRisk =
    summary?.risk.medium ?? 0;

  const lowRisk =
    summary?.risk.low ?? 0;



  /*
   * Risk percentages
   */

  const lowPercentage =
    totalTrees > 0
      ? ((lowRisk / totalTrees) * 100).toFixed(1)
      : "0.0";

  const mediumPercentage =
    totalTrees > 0
      ? ((mediumRisk / totalTrees) * 100).toFixed(1)
      : "0.0";

  const highPercentage =
    totalTrees > 0
      ? ((highRisk / totalTrees) * 100).toFixed(1)
      : "0.0";


  /*
   * Current environmental data
   *
   * Take the first available tree record because
   * the current backend stores environmental data
   * per tree.
   */

  const currentEnvironment =
    trees.length > 0
      ? trees[0]
      : null;


  /*
   * Display only the latest five database records.
   */

  const recentTrees =
    trees.slice(0, 5);


  /* =======================================================
     STATS
     ======================================================= */

  const stats = [

    {
      label: "TREES DETECTED",
      value: loading
        ? "—"
        : totalTrees.toLocaleString(),

      change:
        totalTrees > 0
          ? "DATABASE"
          : "NO DATA",

      description:
        "Active monitored tree records",

      icon: TreePine,
    },

    {
      label: "HAZARDS DETECTED",
      value: loading
        ? "—"
        : (highRisk + mediumRisk).toString(),

      change:
        highRisk + mediumRisk > 0
          ? "REVIEW"
          : "0 ACTIVE",

      description:
        "Medium and high risk trees",

      icon: AlertTriangle,
    },

    {
      label: "HIGH RISK TREES",
      value: loading
        ? "—"
        : highRisk.toString(),

      change:
        highRisk > 0
          ? "PRIORITY"
          : "CLEAR",

      description:
        "Priority inspection records",

      icon: AlertTriangle,
    },

    {
      label: "ACTIVE ALERTS",
      value: loading
        ? "—"
        : alerts.length.toString().padStart(2, "0"),

      change:
        alerts.length > 0
          ? "ACTION"
          : "0 ACTIVE",

      description:
        "Medium and high risk alerts",

      icon: Radio,
    },

  ];


  /* =======================================================
     LOADING
     ======================================================= */

  if (loading) {

    return (
      <section className="dashboard-page">

        <div className="dashboard-header">

          <div>

            <div className="dashboard-eyebrow">
              MUNICIPAL OPERATIONS / OVERVIEW
            </div>

            <h1>
              Control Center
            </h1>

            <p>
              Connecting to ArborVision operational data...
            </p>

          </div>

          <div className="dashboard-header-status">

            <div className="live-indicator">

              <span />

              CONNECTING

            </div>

          </div>

        </div>


        <div
          style={{
            padding: "60px 20px",
            textAlign: "center",
            opacity: 0.7,
          }}
        >
          Loading ArborVision database...
        </div>

      </section>
    );

  }


  /* =======================================================
     ERROR
     ======================================================= */

  if (error) {

    return (
      <section className="dashboard-page">

        <div className="dashboard-header">

          <div>

            <div className="dashboard-eyebrow">
              MUNICIPAL OPERATIONS / OVERVIEW
            </div>

            <h1>
              Control Center
            </h1>

            <p>
              ArborVision backend connection error.
            </p>

          </div>

          <div className="dashboard-header-status">

            <div className="live-indicator">

              <span />

              API OFFLINE

            </div>

          </div>

        </div>


        <div
          className="dashboard-panel"
          style={{
            padding: "40px",
            marginTop: "30px",
          }}
        >

          <div className="panel-kicker">
            SYSTEM ERROR
          </div>

          <h2>
            Unable to load operational data
          </h2>

          <p
            style={{
              marginTop: "12px",
              opacity: 0.7,
            }}
          >
            {error}
          </p>

        </div>

      </section>
    );

  }


  /* =======================================================
     MAIN DASHBOARD
     ======================================================= */

  return (
    <section className="dashboard-page">


      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="dashboard-header">

        <div>

          <div className="dashboard-eyebrow">
            MUNICIPAL OPERATIONS / OVERVIEW
          </div>

          <h1>
            Control Center
          </h1>

          <p>
            Real-time overview of the ArborVision
            municipal tree safety network.
          </p>

        </div>


        <div className="dashboard-header-status">

          <div className="live-indicator">

            <span />

            {summary?.system_status === "OPERATIONAL"
              ? "LIVE MONITORING"
              : "SYSTEM CHECK"}

          </div>


          <div className="last-sync">

            <span>
              API STATUS
            </span>

            <strong>
              {summary?.system_status || "UNKNOWN"}
            </strong>

          </div>

        </div>

      </div>



      {/* =====================================================
          API STATUS
          ===================================================== */}

      <div
        style={{
          marginBottom: "20px",
          fontSize: "11px",
          letterSpacing: "0.08em",
          opacity: 0.55,
        }}
      >
        LIVE DATA SOURCE · ARBORVISION FASTAPI · DATABASE CONNECTED
      </div>



      {/* =====================================================
          STAT CARDS
          ===================================================== */}

      <div className="dashboard-stats">

        {stats.map((stat) => {

          const Icon = stat.icon;

          return (
            <div
              className="stat-card"
              key={stat.label}
            >

              <div className="stat-card-top">

                <div className="stat-icon">

                  <Icon
                    size={17}
                    strokeWidth={1.5}
                  />

                </div>


                <span className="stat-change">
                  {stat.change}
                </span>

              </div>


              <div className="stat-value">
                {stat.value}
              </div>


              <div className="stat-label">
                {stat.label}
              </div>


              <div className="stat-description">
                {stat.description}
              </div>

            </div>
          );

        })}

      </div>



      {/* =====================================================
          MAIN MONITORING GRID
          ===================================================== */}

      <div className="dashboard-main-grid">


        {/* ===================================================
            RISK DISTRIBUTION
            =================================================== */}

        <div className="dashboard-panel risk-panel">

          <div className="panel-header">

            <div>

              <div className="panel-kicker">
                SAFETY ANALYSIS
              </div>

              <h2>
                Risk Distribution
              </h2>

            </div>


            <ShieldCheck
              size={18}
              strokeWidth={1.4}
            />

          </div>


          <div className="risk-content">


            <div className="risk-donut">

              <div className="donut-inner">

                <strong>
                  {totalTrees.toLocaleString()}
                </strong>

                <span>
                  TOTAL TREES
                </span>

              </div>

            </div>


            <div className="risk-legend">


              <div className="risk-row">

                <span className="risk-dot low" />

                <span>
                  LOW
                </span>

                <strong>
                  {lowRisk}
                </strong>

                <small>
                  {lowPercentage}%
                </small>

              </div>


              <div className="risk-row">

                <span className="risk-dot medium" />

                <span>
                  MEDIUM
                </span>

                <strong>
                  {mediumRisk}
                </strong>

                <small>
                  {mediumPercentage}%
                </small>

              </div>


              <div className="risk-row">

                <span className="risk-dot high" />

                <span>
                  HIGH
                </span>

                <strong>
                  {highRisk}
                </strong>

                <small>
                  {highPercentage}%
                </small>

              </div>


              <div className="risk-row">

                <span className="risk-dot critical" />

                <span>
                  —
                </span>

                <strong>
                  0
                </strong>

                <small>
                  N/A
                </small>

              </div>


            </div>

          </div>

        </div>



        {/* ===================================================
            DETECTION ACTIVITY
            =================================================== */}

        <div className="dashboard-panel activity-panel">

          <div className="panel-header">

            <div>

              <div className="panel-kicker">
                LIVE DATABASE STREAM
              </div>

              <h2>
                Detection Activity
              </h2>

            </div>


            <Eye
              size={18}
              strokeWidth={1.4}
            />

          </div>


          <div className="activity-list">

            {recentTrees.length === 0 ? (

              <div
                style={{
                  padding: "20px",
                  opacity: 0.6,
                }}
              >
                No tree records available.
              </div>

            ) : (

              recentTrees.map((tree) => (

                <div
                  className="activity-item"
                  key={tree.tree_id}
                >

                  <div className="activity-time">
                    {formatActivityTime(tree.source_date)}
                  </div>


                  <div className="activity-marker">
                    <span />
                  </div>


                  <div className="activity-info">

                    <strong>
                      {tree.tree_id}
                    </strong>

                    <span>
                      {tree.condition
                        ?.replaceAll("_", " ")
                        .toUpperCase() ||
                        "TREE IDENTIFIED"}
                    </span>

                  </div>


                  <div
                    className={`activity-risk risk-${
                      (
                        tree.risk_level || "LOW"
                      ).toLowerCase()
                    }`}
                  >
                    {tree.risk_level || "LOW"}
                  </div>

                </div>

              ))

            )}

          </div>


          <button
            className="view-all-button"
            type="button"
          >

            VIEW LIVE ACTIVITY

            <ChevronRight size={13} />

          </button>

        </div>

      </div>



      {/* =====================================================
          LOWER MONITORING GRID
          ===================================================== */}

      <div className="dashboard-lower-grid">


        {/* ===================================================
            CAMERA NETWORK
            =================================================== */}

        <div className="dashboard-panel camera-panel">

          <div className="panel-header">

            <div>

              <div className="panel-kicker">
                INFRASTRUCTURE
              </div>

              <h2>
                Camera Network
              </h2>

            </div>


            <Camera
              size={18}
              strokeWidth={1.4}
            />

          </div>


          <div className="camera-summary">

            <div className="camera-number">

              <strong>
                —
              </strong>

              <span>
                NOT CONNECTED
              </span>

            </div>


            <div className="camera-health">

              <div className="health-bar">
                <span />
              </div>

              <small>
                Camera API integration pending
              </small>

            </div>

          </div>


          <div className="camera-list">

            <div>

              <span className="online-dot" />

              <span>
                Detection Pipeline
              </span>

              <strong>
                V4
              </strong>

            </div>


            <div>

              <span className="online-dot" />

              <span>
                Tree Tracking
              </span>

              <strong>
                ACTIVE
              </strong>

            </div>


            <div>

              <span className="warning-dot" />

              <span>
                Live Camera Feed
              </span>

              <strong>
                PENDING
              </strong>

            </div>

          </div>

        </div>



        {/* ===================================================
            ENVIRONMENT
            =================================================== */}

        <div className="dashboard-panel environment-panel">

          <div className="panel-header">

            <div>

              <div className="panel-kicker">
                ENVIRONMENTAL CONDITIONS
              </div>

              <h2>
                Current Conditions
              </h2>

            </div>


            <Cloud
              size={18}
              strokeWidth={1.4}
            />

          </div>


          <div className="environment-main">

            <div className="wind-display">

              <Wind
                size={25}
                strokeWidth={1.3}
              />

              <div>

                <strong>
                  {currentEnvironment?.wind_speed_kmh ??
                    "—"}
                </strong>

                <span>
                  km/h
                </span>

              </div>

            </div>


            <div className="wind-label">
              CURRENT WIND SPEED
            </div>

          </div>


          <div className="environment-data">


            <div>

              <span>
                WIND GUST
              </span>

              <strong>
                {currentEnvironment?.wind_gust_kmh ??
                  "—"}{" "}
                km/h
              </strong>

            </div>


            <div>

              <span>
                DIRECTION
              </span>

              <strong>
                {currentEnvironment?.wind_direction_degrees != null
                  ? `${currentEnvironment.wind_direction_degrees}°`
                  : "—"}
              </strong>

            </div>


            <div>

              <span>
                CONDITION
              </span>

              <strong>
                {currentEnvironment?.wind_speed_kmh != null
                  ? "LIVE DATA"
                  : "NO DATA"}
              </strong>

            </div>


          </div>

        </div>



        {/* ===================================================
            AI SYSTEM
            =================================================== */}

        <div className="dashboard-panel ai-panel">

          <div className="panel-header">

            <div>

              <div className="panel-kicker">
                INTELLIGENCE ENGINE
              </div>

              <h2>
                AI System
              </h2>

            </div>


            <Gauge
              size={18}
              strokeWidth={1.4}
            />

          </div>


          <div className="ai-status">

            <div className="ai-status-icon">

              <CheckCircle2
                size={20}
                strokeWidth={1.5}
              />

            </div>


            <div>

              <strong>
                MODEL OPERATIONAL
              </strong>

              <span>
                YOLOv8 Small · V4 Production Candidate
              </span>

            </div>

          </div>


          <div className="ai-metrics">


            <div>

              <span>
                TREES
              </span>

              <strong>
                {totalTrees}
              </strong>

            </div>


            <div>

              <span>
                TRACKING
              </span>

              <strong>
                BYTE TRACK
              </strong>

            </div>


            <div>

              <span>
                STATUS
              </span>

              <strong>
                OPERATIONAL
              </strong>

            </div>


          </div>

        </div>

      </div>



      {/* =====================================================
          RECENT TREE DETECTIONS
          ===================================================== */}

      <div className="dashboard-panel detection-panel">


        <div className="panel-header">

          <div>

            <div className="panel-kicker">
              TREE MONITORING
            </div>

            <h2>
              Recent Tree Detections
            </h2>

          </div>


          <button
            className="panel-action"
            type="button"
          >

            VIEW DATABASE

            <ArrowUpRight size={13} />

          </button>

        </div>



        <div className="detection-table-wrapper">

          <table className="detection-table">

            <thead>

              <tr>

                <th>
                  TREE ID
                </th>

                <th>
                  LOCATION
                </th>

                <th>
                  DATE
                </th>

                <th>
                  RISK LEVEL
                </th>

                <th>
                  TRACK ID
                </th>

                <th>
                  STATUS
                </th>

                <th />

              </tr>

            </thead>


            <tbody>

              {recentTrees.map((tree) => (

                <tr key={tree.tree_id}>

                  <td>

                    <span className="tree-id">
                      {tree.tree_id}
                    </span>

                  </td>


                  <td>

                    <div className="location-cell">

                      <MapPin size={12} />

                      {tree.latitude != null &&
                      tree.longitude != null
                        ? `${tree.latitude.toFixed(
                            5
                          )}, ${tree.longitude.toFixed(
                            5
                          )}`
                        : "GPS unavailable"}

                    </div>

                  </td>


                  <td>

                    <span className="time-cell">
                      {tree.source_date ? formatActivityTime(tree.source_date) : "—"}
                    </span>

                  </td>


                  <td>

                    <span
                      className={`table-risk risk-${
                        (
                          tree.risk_level || "LOW"
                        ).toLowerCase()
                      }`}
                    >
                      {tree.risk_level || "LOW"}
                    </span>

                  </td>


                  <td>

                    <span className="confidence">
                      {tree.track_id ?? "—"}
                    </span>

                  </td>


                  <td>

                    <span
                      className={`table-status status-${
                        tree.record_status
                          ?.toLowerCase() ||
                        "active"
                      }`}
                    >
                      {tree.record_status ||
                        "ACTIVE"}
                    </span>

                  </td>


                  <td>

                    <button
                      className="row-action"
                      type="button"
                      aria-label={`Open ${tree.tree_id}`}
                    >

                      <ChevronRight size={14} />

                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>



      {/* =====================================================
          AREA INTELLIGENCE
          ===================================================== */}

      <div
        className="dashboard-panel"
        style={{
          marginTop: "20px",
        }}
      >

        <div className="panel-header">

          <div>

            <div className="panel-kicker">
              GEOGRAPHIC INTELLIGENCE
            </div>

            <h2>
              Survey Areas
            </h2>

          </div>

          <MapPin
            size={18}
            strokeWidth={1.4}
          />

        </div>


        <div className="camera-list">

          {areas.map((area) => (

            <div key={area.area_id}>

              <span className="online-dot" />

              <span>
                {area.area_name}
              </span>

              <strong>
                {area.tree_count} TREES
              </strong>

            </div>

          ))}

        </div>

      </div>


    </section>
  );
}

export default Dashboard;

