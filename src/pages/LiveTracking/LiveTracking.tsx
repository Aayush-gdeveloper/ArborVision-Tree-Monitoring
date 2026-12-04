import { useCallback, useEffect, useRef, useState } from "react";
import "./LiveTracking.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000";

type JobStatus =
  | "IDLE"
  | "UPLOADING"
  | "READY_FOR_PROCESSING"
  | "PROCESSING"
  | "YOLO_TRACKING_COMPLETE"
  | "FAILED";

interface JobData {
  job_id: string;
  status: string;

  input?: {
    video?: {
      filename?: string;
    };
    gpx?: {
      filename?: string;
    };
  };

  processing?: {
    yolo_v4?: string;
    bytetrack?: string;
    gps_sync?: string;
    gps_projection?: string;
    wind?: string;
    risk?: string;
    database?: string;
    detection_video?: string;
  };

  results?: {
    detections?: number;
    tracks?: number;
    reliable_tracks?: number;
    trees?: number;
    alerts?: number;
  };

  outputs?: {
    detection_video?: string | null;
    tracking_csv?: string | null;
    gps_output?: string | null;
    risk_output?: string | null;
  };

  error?: string;
  risk_method?: string;
  verification?: {
    passed?: boolean;
    message?: string;
    frames_processed?: number;
    detection_rows_written?: number;
    gps_matched_detections?: number;
    tracking_output_present?: boolean;
    annotated_video_playable?: boolean;
    database_tree_records?: number;
    database_risk_records?: number;
    tree_count_matches?: boolean;
  };
}

function LiveTracking() {
  const [videoFile, setVideoFile] =
    useState<File | null>(null);

  const [gpxFile, setGpxFile] =
    useState<File | null>(null);

  const [status, setStatus] =
    useState<JobStatus>("IDLE");

  const [jobId, setJobId] =
    useState<string | null>(() => window.localStorage.getItem("arborvision-live-job-id"));

  const [job, setJob] =
    useState<JobData | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const pollingRef =
    useRef<number | null>(null);
  const restoredLatestRef = useRef(false);


  // ==========================================================
  // CLEANUP
  // ==========================================================

  // ==========================================================
  // POLL JOB STATUS
  // ==========================================================

  const startPolling = useCallback((
    createdJobId: string
  ) => {

    if (pollingRef.current !== null) {
      window.clearInterval(
        pollingRef.current
      );
    }

    const checkJob = async () => {

      try {

        const response = await fetch(
          `${API_BASE_URL}/api/jobs/${createdJobId}`
        );

        if (!response.ok) {
          throw new Error(
            `Job status error: ${response.status}`
          );
        }

        const data: JobData =
          await response.json();

        setJob(data);

        setStatus(
          data.status as JobStatus
        );


        // ------------------------------------------
        // JOB FINISHED
        // ------------------------------------------

        if (
          data.status ===
            "YOLO_TRACKING_COMPLETE" ||
          data.status === "FAILED"
        ) {

          if (
            pollingRef.current !== null
          ) {

            window.clearInterval(
              pollingRef.current
            );

            pollingRef.current = null;
          }

        }

      } catch (err) {

        console.error(
          "Job polling failed:",
          err
        );

      }

    };


    // Check immediately
    checkJob();


    // Then every 2 seconds
    pollingRef.current =
      window.setInterval(
        checkJob,
        2000
      );
  }, []);

  useEffect(() => {
    if (!jobId) return;
    window.localStorage.setItem("arborvision-live-job-id", jobId);
    startPolling(jobId);
    return () => {
      if (pollingRef.current !== null) {
        window.clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [jobId, startPolling]);

  useEffect(() => {
    if (restoredLatestRef.current || jobId) return;
    restoredLatestRef.current = true;
    fetch(`${API_BASE_URL}/api/jobs`)
      .then((response) => response.ok ? response.json() : null)
      .then((data: { jobs?: JobData[] } | null) => {
        const latestJob = data?.jobs?.[0];
        if (latestJob?.job_id) setJobId(latestJob.job_id);
      })
      .catch((restoreError) => console.warn("Unable to restore the latest analysis job:", restoreError));
  }, [jobId]);


  // ==========================================================
  // START ANALYSIS
  // ==========================================================

  const startAnalysis = async () => {

    if (!videoFile) {

      setError(
        "Please select a video file."
      );

      return;
    }


    if (!gpxFile) {

      setError(
        "Please select a GPX file."
      );

      return;
    }


    setError(null);

    setJob(null);

    setJobId(null);
    window.localStorage.removeItem("arborvision-live-job-id");

    setStatus("UPLOADING");


    try {

      const formData =
        new FormData();

      formData.append(
        "video",
        videoFile
      );

      formData.append(
        "gpx",
        gpxFile
      );


      const response = await fetch(
        `${API_BASE_URL}/api/jobs`,
        {
          method: "POST",
          body: formData,
        }
      );


      if (!response.ok) {

        const message =
          await response.text();

        throw new Error(
          message ||
          `Upload failed: ${response.status}`
        );
      }


      const data =
        await response.json();


      console.log(
        "ArborVision Job Created:",
        data
      );


      const createdJobId =
        data.job_id;


      setJobId(
        createdJobId
      );


      setStatus(
        data.job_status ||
        "PROCESSING"
      );


    } catch (err) {

      console.error(
        "Analysis start failed:",
        err
      );

      setStatus("FAILED");

      setError(
        err instanceof Error
          ? err.message
          : "Unable to start analysis."
      );

    }

  };


  // ==========================================================
  // STATUS HELPERS
  // ==========================================================

  const getStatusLabel = () => {

    switch (status) {

      case "IDLE":
        return "READY";

      case "UPLOADING":
        return "UPLOADING";

      case "READY_FOR_PROCESSING":
        return "QUEUED";

      case "PROCESSING":
        return "AI PROCESSING";

      case "YOLO_TRACKING_COMPLETE":
        return "ANALYSIS COMPLETE";

      case "FAILED":
        return "FAILED";

      default:
        return status;
    }

  };


  const isRunning =
    status === "UPLOADING" ||
    status === "READY_FOR_PROCESSING" ||
    status === "PROCESSING";

  const processedVideoUrl = job && job.outputs?.detection_video
    ? job.outputs.detection_video.startsWith("http")
      ? job.outputs.detection_video
      : `${API_BASE_URL}${job.outputs.detection_video.startsWith("/") ? "" : "/"}${job.outputs.detection_video}`
    : jobId && status === "YOLO_TRACKING_COMPLETE"
      ? `${API_BASE_URL}/api/jobs/${jobId}/video`
      : null;


  // ==========================================================
  // RENDER
  // ==========================================================

  return (

    <div className="live-tracking-page">

      {/* ====================================================
          HEADER
      ==================================================== */}

      <div className="tracking-header">

        <div>

          <div className="section-eyebrow">
            ARBORVISION / VIDEO ANALYSIS
          </div>

          <h1>
            Video Analysis Control
          </h1>

          <p>
            Upload field video and GPS data
            for automated tree detection,
            tracking and intelligence processing.
          </p>

        </div>


        <div
          className={`analysis-status ${
            status.toLowerCase()
          }`}
        >

          <span className="status-dot" />

          {getStatusLabel()}

        </div>

      </div>


      {/* ====================================================
          INPUT SECTION
      ==================================================== */}

      <div className="analysis-grid">

        {/* VIDEO */}

        <div className="analysis-card">

          <div className="card-label">
            FIELD VIDEO
          </div>

          <h2>
            Recorded Dashcam
          </h2>

          <p>
            Choose the survey recording. YOLOv8 will annotate trees and track IDs.
          </p>


          <label className="file-input">

            <input
              type="file"
              accept="video/mp4,video/mov,video/avi,video/mkv"
              disabled={isRunning}
              onChange={(event) => {

                const file =
                  event.target.files?.[0] ||
                  null;

                setVideoFile(file);

                if (file && file.size > 2 * 1024 * 1024 * 1024) {
                  setError("Video must be 2 GB or smaller.");
                  setVideoFile(null);
                  return;
                }

                setError(null);

              }}
            />

            <span>
              {videoFile
                ? `${videoFile.name} · ${(videoFile.size / (1024 * 1024)).toFixed(1)} MB`
                : "SELECT VIDEO"}
            </span>

          </label>

        </div>


        {/* GPX */}

        <div className="analysis-card">

          <div className="card-label">
            GPS DATA
          </div>

          <h2>
            GPX Route
          </h2>

          <p>
            Upload the corresponding GPS
            logger track for spatial mapping.
          </p>


          <label className="file-input">

            <input
              type="file"
              accept=".gpx"
              disabled={isRunning}
              onChange={(event) => {

                const file =
                  event.target.files?.[0] ||
                  null;

                setGpxFile(file);

                setError(null);

              }}
            />

            <span>
              {gpxFile
                ? gpxFile.name
                : "SELECT GPX"}
            </span>

          </label>

        </div>

      </div>


      {/* ====================================================
          START BUTTON
      ==================================================== */}

      <div className="analysis-actions">

        <button
          className="start-analysis-button"
          onClick={startAnalysis}
          disabled={isRunning}
        >

          {isRunning
            ? "ANALYSIS RUNNING..."
            : "START ANALYSIS"}

        </button>


        {jobId && (

          <div className="job-reference">

            JOB ID:
            <strong>
              {jobId}
            </strong>

          </div>

        )}

      </div>


      {/* ====================================================
          ERROR
      ==================================================== */}

      {error && (

        <div className="analysis-error">

          <strong>
            SYSTEM ERROR
          </strong>

          <span>
            {error}
          </span>

        </div>

      )}


      {/* ====================================================
          PROCESSING PIPELINE
      ==================================================== */}

      <div className="pipeline-card">

        <div className="card-label">
          PROCESSING PIPELINE
        </div>

        <h2>
          AI Analysis Pipeline
        </h2>


        <div className="pipeline">

          <PipelineStep
            title="YOLOv8"
            value={
              job?.processing?.yolo_v4 ||
              "PENDING"
            }
          />

          <PipelineStep
            title="BYTE TRACK"
            value={
              job?.processing?.bytetrack ||
              "PENDING"
            }
          />

          <PipelineStep
            title="GPS SYNC"
            value={
              job?.processing?.gps_sync ||
              "PENDING"
            }
          />

          <PipelineStep
            title="GPS PROJECTION"
            value={
              job?.processing?.gps_projection ||
              "PENDING"
            }
          />

          <PipelineStep
            title="WIND"
            value={
              job?.processing?.wind ||
              "PENDING"
            }
          />

          <PipelineStep
            title="RISK"
            value={
              job?.processing?.risk ||
              "PENDING"
            }
          />

          <PipelineStep
            title="DATABASE"
            value={
              job?.processing?.database ||
              "PENDING"
            }
          />

          <PipelineStep
            title="ANNOTATED VIDEO"
            value={job?.processing?.detection_video || "PENDING"}
          />

        </div>

      </div>


      {/* ====================================================
          RESULTS
      ==================================================== */}

      {job && (

        <div className="results-card">

          <div className="card-label">
            ANALYSIS RESULTS
          </div>

          <h2>
            Processing Summary
          </h2>


          <div className="result-grid">

            <Result
              label="DETECTIONS"
              value={
                job.results?.detections ??
                0
              }
            />

            <Result
              label="TRACKS"
              value={
                job.results?.tracks ??
                0
              }
            />

            <Result
              label="RELIABLE TRACKS"
              value={
                job.results?.reliable_tracks ??
                0
              }
            />

            <Result
              label="TREES"
              value={
                job.results?.trees ??
                0
              }
            />

            <Result
              label="ALERTS"
              value={
                job.results?.alerts ??
                0
              }
            />

          </div>

          {job.risk_method && <p className="risk-method-note">Risk screening: {job.risk_method}</p>}

          {job.verification && (
            <section className={`tracking-verification${job.verification.passed ? " passed" : " failed"}`} aria-live="polite">
              <div className="card-label">END-TO-END CHECK {job.verification.passed ? "PASSED" : "NEEDS ATTENTION"}</div>
              {job.verification.passed ? (
                <div className="tracking-verification-grid">
                  <span><strong>{job.verification.frames_processed ?? 0}</strong> frames processed</span>
                  <span><strong>{job.verification.gps_matched_detections ?? 0}</strong> GPS-linked detections</span>
                  <span><strong>{job.verification.database_tree_records ?? 0}</strong> tree records saved</span>
                  <span><strong>{job.verification.database_risk_records ?? 0}</strong> risk records saved</span>
                  <span><strong>{job.verification.annotated_video_playable ? "Verified" : "Missing"}</strong> annotated video playback</span>
                </div>
              ) : <p>{job.verification.message || "The saved records or generated outputs did not pass verification."}</p>}
            </section>
          )}

          {processedVideoUrl && status === "YOLO_TRACKING_COMPLETE" && (
            <section className="processed-video-section" aria-label="Processed YOLOv8 video">
              <div className="processed-video-heading">
                <div>
                  <div className="card-label">YOLOV8 · BYTETRACK</div>
                  <h3>Processed field video</h3>
                </div>
                <span className="video-ready-badge"><i /> READY TO REVIEW</span>
              </div>
              <video className="processed-video" controls preload="metadata" src={processedVideoUrl} />
              <p className="video-caption">Detections and track IDs are drawn over the uploaded footage. GPS positions are synchronized from the uploaded GPX route.</p>
            </section>
          )}


          {/* OUTPUTS */}

          <div className="output-section">

            <div className="card-label">
              GENERATED OUTPUTS
            </div>


            <div className="output-row">

              <span>
                Detection Video
              </span>

              <strong>{job.outputs?.detection_video ? "AVAILABLE" : "PENDING"}</strong>

            </div>


            <div className="output-row">

              <span>
                Tracking CSV
              </span>

              <strong>{job.outputs?.tracking_csv ? <a href={`${API_BASE_URL}${job.outputs.tracking_csv}`} target="_blank" rel="noreferrer">DOWNLOAD</a> : "PENDING"}</strong>

            </div>


            <div className="output-row">

              <span>
                GPS Output
              </span>

              <strong>{job.outputs?.gps_output ? <a href={`${API_BASE_URL}${job.outputs.gps_output}`} target="_blank" rel="noreferrer">DOWNLOAD</a> : "PENDING"}</strong>

            </div>


            <div className="output-row">

              <span>
                Risk Output
              </span>

              <strong>{job.outputs?.risk_output ? <a href={`${API_BASE_URL}${job.outputs.risk_output}`} target="_blank" rel="noreferrer">DOWNLOAD</a> : "PENDING"}</strong>

            </div>

          </div>

        </div>

      )}

    </div>

  );
}


// ============================================================
// PIPELINE COMPONENT
// ============================================================

function PipelineStep({
  title,
  value,
}: {
  title: string;
  value: string;
}) {

  const completed =
    value === "COMPLETED";

  const processing =
    value === "PROCESSING" ||
    value === "RUNNING";

  return (

    <div
      className={`pipeline-step ${
        completed
          ? "completed"
          : processing
          ? "processing"
          : ""
      }`}
    >

      <div className="pipeline-indicator">

        {completed
          ? "✓"
          : processing
          ? "●"
          : "—"}

      </div>

      <div>

        <strong>
          {title}
        </strong>

        <span>
          {value}
        </span>

      </div>

    </div>

  );

}


// ============================================================
// RESULT COMPONENT
// ============================================================

function Result({
  label,
  value,
}: {
  label: string;
  value: number;
}) {

  return (

    <div className="result-item">

      <span>
        {label}
      </span>

      <strong>
        {value}
      </strong>

    </div>

  );

}


export default LiveTracking;

