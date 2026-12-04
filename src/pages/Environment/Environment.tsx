import { useState } from "react";

import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Cloud,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
  Zap,
} from "lucide-react";

import "./Environment.css";


type Reading = {
  time: string;
  wind: number;
  gust: number;
  temperature: number;
};


const readings: Reading[] = [
  {
    time: "18:00",
    wind: 14,
    gust: 21,
    temperature: 28.4,
  },
  {
    time: "18:05",
    wind: 15,
    gust: 23,
    temperature: 28.1,
  },
  {
    time: "18:10",
    wind: 16,
    gust: 24,
    temperature: 27.9,
  },
  {
    time: "18:15",
    wind: 17,
    gust: 27,
    temperature: 27.7,
  },
  {
    time: "18:20",
    wind: 18,
    gust: 29,
    temperature: 27.5,
  },
  {
    time: "18:25",
    wind: 17,
    gust: 28,
    temperature: 27.3,
  },
  {
    time: "18:30",
    wind: 18,
    gust: 31,
    temperature: 27.1,
  },
  {
    time: "18:35",
    wind: 18,
    gust: 32,
    temperature: 26.9,
  },
  {
    time: "18:40",
    wind: 18,
    gust: 34,
    temperature: 26.8,
  },
];


const zones = [
  {
    zone: "ZONE A",
    location: "Andheri East",
    wind: 18,
    gust: 34,
    status: "NORMAL",
  },
  {
    zone: "ZONE B",
    location: "Vile Parle",
    wind: 14,
    gust: 24,
    status: "NORMAL",
  },
  {
    zone: "ZONE C",
    location: "Bandra West",
    wind: 21,
    gust: 37,
    status: "WATCH",
  },
  {
    zone: "ZONE D",
    location: "Powai",
    wind: 16,
    gust: 29,
    status: "NORMAL",
  },
  {
    zone: "ZONE E",
    location: "Juhu",
    wind: 24,
    gust: 41,
    status: "ELEVATED",
  },
];


function Environment() {

  const [selectedRange, setSelectedRange] =
    useState<"1H" | "6H" | "24H">("1H");

  const [autoRefresh, setAutoRefresh] =
    useState(true);


  const currentReading =
    readings[readings.length - 1];


  return (
    <section className="environment-page">


      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="environment-header">

        <div>

          <div className="environment-eyebrow">
            ENVIRONMENTAL MONITORING / WEATHER NETWORK
          </div>

          <h1>
            Environment
          </h1>

          <p>
            Live environmental conditions and
            wind-risk monitoring across monitored zones.
          </p>

        </div>


        <div className="environment-header-right">

          <div className="environment-location">

            <MapPin size={12} />

            MUMBAI METROPOLITAN REGION

          </div>


          <button
            className={`refresh-button ${
              autoRefresh
                ? "refresh-active"
                : ""
            }`}
            type="button"
            onClick={() =>
              setAutoRefresh(!autoRefresh)
            }
          >

            <RefreshCw size={12} />

            {autoRefresh
              ? "AUTO REFRESH ON"
              : "AUTO REFRESH OFF"}

          </button>

        </div>

      </div>



      {/* =====================================================
          CURRENT CONDITIONS
          ===================================================== */}

      <div className="environment-top-grid">


        {/* MAIN WIND CARD */}

        <div className="wind-main-card">

          <div className="wind-card-header">

            <div>

              <span>
                CURRENT WIND SPEED
              </span>

              <small>
                ANDHERI EAST · ZONE A
              </small>

            </div>

            <Wind size={19} />

          </div>


          <div className="wind-main-value">

            <strong>
              {currentReading.wind}
            </strong>

            <span>
              km/h
            </span>

          </div>


          <div className="wind-status">

            <span />

            NORMAL CONDITIONS

          </div>


          <div className="wind-meter">

            <div
              className="wind-meter-fill"
              style={{
                width: `${Math.min(
                  (currentReading.wind / 80) * 100,
                  100
                )}%`,
              }}
            />

            <div className="wind-marker">
              35 km/h ALERT
            </div>

          </div>


          <div className="wind-card-footer">

            <span>
              THRESHOLD
              <strong>35 km/h</strong>
            </span>

            <span>
              PEAK GUST
              <strong>
                {currentReading.gust} km/h
              </strong>
            </span>

          </div>

        </div>



        {/* ENVIRONMENT METRICS */}

        <div className="environment-metrics">


          <MetricCard
            icon={<Thermometer size={16} />}
            label="TEMPERATURE"
            value="26.8"
            unit="°C"
            change="-1.6°C"
            direction="down"
          />


          <MetricCard
            icon={<Droplets size={16} />}
            label="HUMIDITY"
            value="78"
            unit="%"
            change="+4%"
            direction="up"
          />


          <MetricCard
            icon={<Cloud size={16} />}
            label="WEATHER"
            value="OVERCAST"
            unit=""
            change="STABLE"
            direction="neutral"
          />


          <MetricCard
            icon={<Gauge size={16} />}
            label="PRESSURE"
            value="1008"
            unit="hPa"
            change="-2 hPa"
            direction="down"
          />

        </div>

      </div>



      {/* =====================================================
          WIND HISTORY
          ===================================================== */}

      <div className="environment-panel">


        <div className="environment-panel-header">

          <div>

            <div className="environment-panel-kicker">
              ENVIRONMENTAL TELEMETRY
            </div>

            <h2>
              Wind Activity
            </h2>

          </div>


          <div className="range-selector">

            {(
              ["1H", "6H", "24H"] as const
            ).map((range) => (

              <button
                key={range}
                type="button"
                className={
                  selectedRange === range
                    ? "range-active"
                    : ""
                }
                onClick={() =>
                  setSelectedRange(range)
                }
              >
                {range}
              </button>

            ))}

          </div>

        </div>


        {/* CHART */}

        <div className="wind-chart">

          <div className="chart-y-axis">

            <span>80</span>
            <span>60</span>
            <span>40</span>
            <span>20</span>
            <span>0</span>

          </div>


          <div className="chart-area">

            <div className="chart-grid-line line-80" />
            <div className="chart-grid-line line-60" />
            <div className="chart-grid-line line-40" />
            <div className="chart-grid-line line-20" />
            <div className="chart-grid-line line-0" />


            {/* Alert threshold */}

            <div className="alert-threshold-line">

              <span>
                ALERT THRESHOLD · 35 KM/H
              </span>

            </div>


            <svg
              className="wind-svg"
              viewBox="0 0 900 230"
              preserveAspectRatio="none"
            >

              <polyline
                points="
                  0,187
                  110,181
                  220,175
                  330,169
                  440,161
                  550,169
                  660,160
                  770,160
                  900,160
                "
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />

            </svg>


            <div className="chart-points">

              {readings.map(
                (reading, index) => (

                  <div
                    key={reading.time}
                    className="chart-point"
                    style={{
                      left: `${
                        (index /
                          (readings.length - 1)) *
                        100
                      }%`,
                      bottom: `${
                        (reading.wind / 80) *
                        100
                      }%`,
                    }}
                  />

                )
              )}

            </div>


            <div className="chart-x-axis">

              {readings
                .filter(
                  (_, index) =>
                    index % 2 === 0
                )
                .map((reading) => (

                  <span key={reading.time}>
                    {reading.time}
                  </span>

                ))}

            </div>

          </div>

        </div>


        <div className="chart-legend">

          <span>

            <i className="legend-wind" />

            WIND SPEED

          </span>

          <span>

            <i className="legend-threshold" />

            SAFETY THRESHOLD

          </span>

        </div>

      </div>



      {/* =====================================================
          ZONE MONITORING
          ===================================================== */}

      <div className="environment-panel">


        <div className="environment-panel-header">

          <div>

            <div className="environment-panel-kicker">
              ZONE TELEMETRY
            </div>

            <h2>
              Environmental Conditions by Zone
            </h2>

          </div>


          <div className="zone-live">

            <span />

            LIVE

          </div>

        </div>


        <div className="zone-grid">

          {zones.map((zone) => (

            <div
              className={`zone-card zone-${zone.status.toLowerCase()}`}
              key={zone.zone}
            >


              <div className="zone-card-top">

                <span>
                  {zone.zone}
                </span>

                <Wind size={14} />

              </div>


              <strong>
                {zone.location}
              </strong>


              <div className="zone-wind">

                <span>
                  {zone.wind}
                </span>

                <small>
                  km/h
                </small>

              </div>


              <div className="zone-gust">

                PEAK GUST

                <strong>
                  {zone.gust} km/h
                </strong>

              </div>


              <div className="zone-status">

                <span />

                {zone.status}

              </div>

            </div>

          ))}

        </div>

      </div>



      {/* =====================================================
          SAFETY CORRELATION
          ===================================================== */}

      <div className="environment-bottom-grid">


        <div className="environment-panel correlation-panel">

          <div className="environment-panel-header">

            <div>

              <div className="environment-panel-kicker">
                RISK CORRELATION
              </div>

              <h2>
                Wind / Tree Risk
              </h2>

            </div>

            <Activity size={16} />

          </div>


          <div className="correlation-content">

            <div className="correlation-value">

              <strong>
                LOW
              </strong>

              <span>
                CURRENT ENVIRONMENTAL RISK
              </span>

            </div>


            <div className="correlation-bars">

              <div>

                <span>
                  WIND PRESSURE
                </span>

                <div className="correlation-bar">

                  <i
                    style={{
                      width: "28%",
                    }}
                  />

                </div>

              </div>


              <div>

                <span>
                  TREE EXPOSURE
                </span>

                <div className="correlation-bar">

                  <i
                    style={{
                      width: "43%",
                    }}
                  />

                </div>

              </div>


              <div>

                <span>
                  COMBINED RISK
                </span>

                <div className="correlation-bar">

                  <i
                    style={{
                      width: "34%",
                    }}
                  />

                </div>

              </div>

            </div>

          </div>

        </div>



        <div className="environment-panel safety-panel">

          <div className="environment-panel-header">

            <div>

              <div className="environment-panel-kicker">
                SAFETY ENGINE
              </div>

              <h2>
                Environmental Rules
              </h2>

            </div>

            <Zap size={16} />

          </div>


          <SafetyRule
            icon={<Wind size={12} />}
            label="WIND ALERT"
            value="35 km/h"
            active
          />


          <SafetyRule
            icon={<AlertTriangle size={12} />}
            label="CRITICAL WIND"
            value="55 km/h"
            active
          />


          <SafetyRule
            icon={<Gauge size={12} />}
            label="CURRENT MARGIN"
            value="17 km/h"
            active
          />

        </div>

      </div>



      {/* =====================================================
          FOOTER
          ===================================================== */}

      <div className="environment-footer">

        <div>

          <Activity size={11} />

          ENVIRONMENT SENSOR NETWORK · OPERATIONAL

        </div>


        <div>

          LAST UPDATE · 18:42:16

        </div>

      </div>

    </section>
  );
}



/* =========================================================
   METRIC CARD
   ========================================================= */

type MetricCardProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  change: string;
  direction: "up" | "down" | "neutral";
};


function MetricCard({
  icon,
  label,
  value,
  unit,
  change,
  direction,
}: MetricCardProps) {

  return (
    <div className="metric-card">

      <div className="metric-top">

        <span>
          {icon}
        </span>

        <label>
          {label}
        </label>

      </div>


      <div className="metric-value">

        <strong>
          {value}
        </strong>

        <small>
          {unit}
        </small>

      </div>


      <div
        className={`metric-change metric-${direction}`}
      >

        {direction === "up" && (
          <ArrowUp size={10} />
        )}

        {direction === "down" && (
          <ArrowDown size={10} />
        )}

        {change}

      </div>

    </div>
  );
}



/* =========================================================
   SAFETY RULE
   ========================================================= */

type SafetyRuleProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
  active: boolean;
};


function SafetyRule({
  icon,
  label,
  value,
  active,
}: SafetyRuleProps) {

  return (
    <div className="safety-rule">

      <div className="safety-rule-icon">
        {icon}
      </div>


      <div>

        <span>
          {label}
        </span>

        <strong>
          {value}
        </strong>

      </div>


      <div
        className={
          active
            ? "rule-active"
            : "rule-inactive"
        }
      >

        <span />

        {active
          ? "ACTIVE"
          : "OFF"}

      </div>

    </div>
  );
}


export default Environment;

