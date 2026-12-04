import { useMemo, useState } from "react";

import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Filter,
  MapPin,
  Radio,
  Search,
  ShieldAlert,
  TreePine,
  Wind,
  X,
  Zap,
} from "lucide-react";

import "./Alerts.css";


type AlertSeverity =
  | "CRITICAL"
  | "HIGH"
  | "MEDIUM"
  | "LOW";

type AlertStatus =
  | "ACTIVE"
  | "ACKNOWLEDGED"
  | "RESOLVED";


type AlertRecord = {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: AlertStatus;
  treeId: string;
  location: string;
  zone: string;
  time: string;
  source: string;
  confidence: string;
};


const initialAlerts: AlertRecord[] = [
  {
    id: "ALT-0048",
    title: "Critical structural risk detected",
    description:
      "AI model detected significant structural instability in the monitored tree.",
    severity: "CRITICAL",
    status: "ACTIVE",
    treeId: "TR-1017",
    location: "Juhu",
    zone: "ZONE E",
    time: "18:41:52",
    source: "YOLOv8",
    confidence: "95.8%",
  },
  {
    id: "ALT-0047",
    title: "High-risk tree identified",
    description:
      "Potential branch failure detected during live camera monitoring.",
    severity: "HIGH",
    status: "ACTIVE",
    treeId: "TR-1024",
    location: "Andheri East",
    zone: "ZONE A",
    time: "18:42:16",
    source: "VISION ENGINE",
    confidence: "94.2%",
  },
  {
    id: "ALT-0046",
    title: "Wind threshold exceeded",
    description:
      "Environmental monitoring detected wind conditions above the configured safety threshold.",
    severity: "HIGH",
    status: "ACKNOWLEDGED",
    treeId: "ENV-001",
    location: "Andheri East",
    zone: "ZONE A",
    time: "18:37:04",
    source: "WEATHER API",
    confidence: "—",
  },
  {
    id: "ALT-0045",
    title: "Tree requires inspection",
    description:
      "Repeated medium-risk detections have triggered a manual inspection recommendation.",
    severity: "MEDIUM",
    status: "ACTIVE",
    treeId: "TR-1022",
    location: "Andheri East",
    zone: "ZONE A",
    time: "18:35:27",
    source: "RISK ENGINE",
    confidence: "91.6%",
  },
  {
    id: "ALT-0044",
    title: "Camera obstruction detected",
    description:
      "Camera image quality has decreased and may affect detection accuracy.",
    severity: "MEDIUM",
    status: "ACKNOWLEDGED",
    treeId: "CAM-03",
    location: "Bandra West",
    zone: "ZONE C",
    time: "18:29:11",
    source: "CAMERA SYSTEM",
    confidence: "—",
  },
  {
    id: "ALT-0043",
    title: "Routine risk notification",
    description:
      "Tree monitoring system recorded a low-priority environmental change.",
    severity: "LOW",
    status: "RESOLVED",
    treeId: "TR-1021",
    location: "Bandra West",
    zone: "ZONE C",
    time: "18:21:48",
    source: "RISK ENGINE",
    confidence: "96.1%",
  },
];


function Alerts() {

  const [alerts, setAlerts] =
    useState<AlertRecord[]>(initialAlerts);

  const [severityFilter, setSeverityFilter] =
    useState<"ALL" | AlertSeverity>("ALL");

  const [statusFilter, setStatusFilter] =
    useState<"ALL" | AlertStatus>("ALL");

  const [search, setSearch] =
    useState("");

  const [selectedAlert, setSelectedAlert] =
    useState<AlertRecord | null>(null);


  const filteredAlerts = useMemo(() => {

    return alerts.filter((alert) => {

      const value = search
        .toLowerCase()
        .trim();

      const matchesSearch =
        !value ||
        alert.id.toLowerCase().includes(value) ||
        alert.title.toLowerCase().includes(value) ||
        alert.treeId.toLowerCase().includes(value) ||
        alert.location.toLowerCase().includes(value);

      const matchesSeverity =
        severityFilter === "ALL" ||
        alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        alert.status === statusFilter;

      return (
        matchesSearch &&
        matchesSeverity &&
        matchesStatus
      );

    });

  }, [
    alerts,
    search,
    severityFilter,
    statusFilter,
  ]);


  const activeCount =
    alerts.filter(
      (alert) => alert.status === "ACTIVE"
    ).length;


  const criticalCount =
    alerts.filter(
      (alert) => alert.severity === "CRITICAL"
    ).length;


  const highCount =
    alerts.filter(
      (alert) => alert.severity === "HIGH"
    ).length;


  const acknowledgeAlert = (
    alertId: string
  ) => {

    setAlerts((current) =>
      current.map((alert) =>
        alert.id === alertId
          ? {
              ...alert,
              status: "ACKNOWLEDGED",
            }
          : alert
      )
    );


    if (selectedAlert?.id === alertId) {

      setSelectedAlert({
        ...selectedAlert,
        status: "ACKNOWLEDGED",
      });

    }

  };


  const resolveAlert = (
    alertId: string
  ) => {

    setAlerts((current) =>
      current.map((alert) =>
        alert.id === alertId
          ? {
              ...alert,
              status: "RESOLVED",
            }
          : alert
      )
    );


    setSelectedAlert(null);

  };


  return (
    <section className="alerts-page">


      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="alerts-header">

        <div>

          <div className="alerts-eyebrow">
            SAFETY OPERATIONS / INCIDENT MANAGEMENT
          </div>

          <h1>
            Alerts Center
          </h1>

          <p>
            Monitor, acknowledge and resolve
            safety events across the ArborVision network.
          </p>

        </div>


        <div className="alerts-live">

          <span />

          ALERT SYSTEM ACTIVE

        </div>

      </div>



      {/* =====================================================
          SUMMARY
          ===================================================== */}

      <div className="alerts-summary">


        <div className="alert-summary-card active-card">

          <div className="summary-icon">
            <Bell size={16} />
          </div>

          <div>
            <strong>
              {activeCount}
            </strong>

            <span>
              ACTIVE ALERTS
            </span>
          </div>

        </div>


        <div className="alert-summary-card critical-card">

          <div className="summary-icon">
            <ShieldAlert size={16} />
          </div>

          <div>
            <strong>
              {criticalCount}
            </strong>

            <span>
              CRITICAL
            </span>
          </div>

        </div>


        <div className="alert-summary-card high-card">

          <div className="summary-icon">
            <AlertTriangle size={16} />
          </div>

          <div>
            <strong>
              {highCount}
            </strong>

            <span>
              HIGH PRIORITY
            </span>
          </div>

        </div>


        <div className="alert-summary-card">

          <div className="summary-icon">
            <CheckCircle2 size={16} />
          </div>

          <div>
            <strong>
              {
                alerts.filter(
                  (alert) =>
                    alert.status === "RESOLVED"
                ).length
              }
            </strong>

            <span>
              RESOLVED TODAY
            </span>
          </div>

        </div>

      </div>



      {/* =====================================================
          OPERATIONS STRIP
          ===================================================== */}

      <div className="alert-operations">

        <div className="operation-item">

          <Radio size={13} />

          <div>

            <span>
              LIVE MONITORING
            </span>

            <strong>
              26 CAMERAS CONNECTED
            </strong>

          </div>

        </div>


        <div className="operation-item">

          <Wind size={13} />

          <div>

            <span>
              WIND MONITORING
            </span>

            <strong>
              18 km/h · MODERATE
            </strong>

          </div>

        </div>


        <div className="operation-item">

          <Zap size={13} />

          <div>

            <span>
              RESPONSE MODE
            </span>

            <strong>
              STANDARD
            </strong>

          </div>

        </div>

      </div>



      {/* =====================================================
          FILTER BAR
          ===================================================== */}

      <div className="alerts-toolbar">


        <div className="alerts-search">

          <Search size={14} />

          <input
            type="text"
            placeholder="Search alert, tree ID, location..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

        </div>


        <div className="alerts-select">

          <Filter size={12} />

          <select
            value={severityFilter}
            onChange={(event) =>
              setSeverityFilter(
                event.target.value as
                  | "ALL"
                  | AlertSeverity
              )
            }
          >

            <option value="ALL">
              ALL SEVERITY
            </option>

            <option value="CRITICAL">
              CRITICAL
            </option>

            <option value="HIGH">
              HIGH
            </option>

            <option value="MEDIUM">
              MEDIUM
            </option>

            <option value="LOW">
              LOW
            </option>

          </select>

        </div>


        <div className="alerts-select">

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as
                  | "ALL"
                  | AlertStatus
              )
            }
          >

            <option value="ALL">
              ALL STATUS
            </option>

            <option value="ACTIVE">
              ACTIVE
            </option>

            <option value="ACKNOWLEDGED">
              ACKNOWLEDGED
            </option>

            <option value="RESOLVED">
              RESOLVED
            </option>

          </select>

        </div>


        <div className="alerts-count">

          SHOWING

          <strong>
            {filteredAlerts.length}
          </strong>

          ALERTS

        </div>

      </div>



      {/* =====================================================
          ALERT LIST
          ===================================================== */}

      <div className="alerts-panel">


        <div className="alerts-panel-header">

          <div>

            <div className="alerts-panel-kicker">
              INCIDENT QUEUE
            </div>

            <h2>
              Current Safety Events
            </h2>

          </div>


          <div className="queue-status">

            <span />

            QUEUE UPDATED 18:42

          </div>

        </div>


        <div className="alert-list">

          {filteredAlerts.map((alert) => (

            <div
              className={`alert-row severity-${alert.severity.toLowerCase()}`}
              key={alert.id}
              onClick={() =>
                setSelectedAlert(alert)
              }
            >


              <div className="alert-severity-bar" />


              <div className="alert-main-icon">

                {alert.severity === "CRITICAL" && (
                  <ShieldAlert size={17} />
                )}

                {alert.severity === "HIGH" && (
                  <AlertTriangle size={17} />
                )}

                {alert.severity === "MEDIUM" && (
                  <AlertTriangle size={17} />
                )}

                {alert.severity === "LOW" && (
                  <Bell size={17} />
                )}

              </div>


              <div className="alert-content">

                <div className="alert-title-line">

                  <strong>
                    {alert.title}
                  </strong>

                  <span
                    className={`severity-label severity-label-${alert.severity.toLowerCase()}`}
                  >
                    {alert.severity}
                  </span>

                </div>


                <p>
                  {alert.description}
                </p>


                <div className="alert-meta">

                  <span>
                    <TreePine size={10} />
                    {alert.treeId}
                  </span>

                  <span>
                    <MapPin size={10} />
                    {alert.location}
                  </span>

                  <span>
                    <Clock3 size={10} />
                    {alert.time}
                  </span>

                  <span>
                    SOURCE · {alert.source}
                  </span>

                </div>

              </div>


              <div className="alert-row-right">

                <span
                  className={`alert-status alert-status-${alert.status.toLowerCase()}`}
                >
                  <span />
                  {alert.status}
                </span>


                <ChevronRight
                  size={15}
                  className="alert-chevron"
                />

              </div>

            </div>

          ))}


          {filteredAlerts.length === 0 && (

            <div className="alerts-empty">

              <CheckCircle2 size={22} />

              <strong>
                No alerts found
              </strong>

              <span>
                Try changing your filters or search.
              </span>

            </div>

          )}

        </div>

      </div>



      {/* =====================================================
          DETAIL DRAWER
          ===================================================== */}

      {selectedAlert && (

        <div
          className="alert-overlay"
          onClick={() =>
            setSelectedAlert(null)
          }
        >

          <aside
            className="alert-drawer"
            onClick={(event) =>
              event.stopPropagation()
            }
          >


            <div className="alert-drawer-header">

              <div>

                <span>
                  INCIDENT
                </span>

                <h2>
                  {selectedAlert.id}
                </h2>

              </div>


              <button
                type="button"
                onClick={() =>
                  setSelectedAlert(null)
                }
              >
                <X size={16} />
              </button>

            </div>



            <div
              className={`drawer-alert-banner drawer-${selectedAlert.severity.toLowerCase()}`}
            >

              <ShieldAlert size={19} />

              <div>

                <span>
                  {selectedAlert.severity} PRIORITY
                </span>

                <strong>
                  {selectedAlert.title}
                </strong>

              </div>

            </div>



            <div className="drawer-description">

              <span>
                INCIDENT DESCRIPTION
              </span>

              <p>
                {selectedAlert.description}
              </p>

            </div>



            <div className="drawer-alert-details">


              <div>

                <span>
                  TREE / ASSET
                </span>

                <strong>
                  {selectedAlert.treeId}
                </strong>

              </div>


              <div>

                <span>
                  LOCATION
                </span>

                <strong>
                  {selectedAlert.location}
                </strong>

              </div>


              <div>

                <span>
                  ZONE
                </span>

                <strong>
                  {selectedAlert.zone}
                </strong>

              </div>


              <div>

                <span>
                  DETECTION TIME
                </span>

                <strong>
                  {selectedAlert.time}
                </strong>

              </div>


              <div>

                <span>
                  DETECTION SOURCE
                </span>

                <strong>
                  {selectedAlert.source}
                </strong>

              </div>


              <div>

                <span>
                  AI CONFIDENCE
                </span>

                <strong>
                  {selectedAlert.confidence}
                </strong>

              </div>

            </div>



            <div className="drawer-response">

              <div className="drawer-response-title">
                RESPONSE STATUS
              </div>


              <div className="drawer-current-status">

                <span />

                {selectedAlert.status}

              </div>


              <div className="drawer-actions">

                {selectedAlert.status === "ACTIVE" && (

                  <button
                    className="acknowledge-button"
                    type="button"
                    onClick={() =>
                      acknowledgeAlert(
                        selectedAlert.id
                      )
                    }
                  >

                    <Check size={14} />

                    ACKNOWLEDGE ALERT

                  </button>

                )}


                {selectedAlert.status !== "RESOLVED" && (

                  <button
                    className="resolve-button"
                    type="button"
                    onClick={() =>
                      resolveAlert(
                        selectedAlert.id
                      )
                    }
                  >

                    <CheckCircle2 size={14} />

                    MARK AS RESOLVED

                  </button>

                )}

              </div>

            </div>


          </aside>

        </div>

      )}

    </section>
  );
}

export default Alerts;
