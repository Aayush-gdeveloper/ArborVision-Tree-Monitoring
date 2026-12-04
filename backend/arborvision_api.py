from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from fastapi.middleware.cors import CORSMiddleware

from pathlib import Path
from datetime import datetime, timezone
import sqlite3
import json
import shutil
import uuid
import threading
import os
import time
import importlib.util
import requests
from urllib.parse import urlencode


# ============================================================
# ARBORVISION — CONTROL ROOM API
# LOCAL MAC VERSION
# ============================================================

BASE_DIR = Path.home() / "ArborVision"
BACKEND_DIR = BASE_DIR / "backend"
MODEL_PATH = BACKEND_DIR / "arborvision_v4_best.pt"
CONTROL_ROOM_DIR = BASE_DIR / "control_room"

DATABASE_PATH = BACKEND_DIR / "arborvision.db"

UPLOAD_DIR = CONTROL_ROOM_DIR / "uploads"
PROCESSED_DIR = CONTROL_ROOM_DIR / "processed"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)


VIDEO_EXTENSIONS = {
    ".mp4",
    ".mov",
    ".avi",
    ".mkv",
}

GPX_EXTENSION = ".gpx"


class TreeCreate(BaseModel):
    tree_id: str | None = Field(default=None, min_length=1, max_length=80)
    area_id: str = Field(min_length=1, max_length=80)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    condition: str = Field(default="OBSERVED", min_length=1, max_length=80)


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(
    title="ArborVision API",
    description="ArborVision Tree Intelligence and Video Analysis API",
    version="11.0.0",
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# DATABASE
# ============================================================

def get_db():
    connection = sqlite3.connect(str(DATABASE_PATH))
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():

    connection = get_db()

    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS areas (
            area_id TEXT PRIMARY KEY,
            area_name TEXT NOT NULL,
            area_type TEXT,
            source TEXT,
            status TEXT
        );

        CREATE TABLE IF NOT EXISTS surveys (
            survey_id TEXT PRIMARY KEY,
            survey_date TEXT,
            area_id TEXT NOT NULL,
            input_source TEXT,
            gps_source TEXT,
            detection_model TEXT,
            tracking_method TEXT,
            tree_records INTEGER,
            coordinate_status TEXT,
            status TEXT
        );

        CREATE TABLE IF NOT EXISTS trees (
            tree_id TEXT PRIMARY KEY,
            track_id INTEGER,
            area_id TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            coordinate_status TEXT,
            condition TEXT,
            record_status TEXT,
            source_date TEXT,
            data_version TEXT
        );

        CREATE TABLE IF NOT EXISTS environmental_data (
            environmental_id INTEGER PRIMARY KEY AUTOINCREMENT,
            tree_id TEXT NOT NULL,
            wind_speed_kmh REAL,
            wind_gust_kmh REAL,
            wind_direction_degrees REAL,
            wind_source TEXT,
            wind_observation_time_utc TEXT
        );

        CREATE TABLE IF NOT EXISTS risk_assessments (
            risk_id INTEGER PRIMARY KEY AUTOINCREMENT,
            tree_id TEXT NOT NULL,
            risk_score REAL,
            risk_level TEXT,
            risk_status TEXT,
            assessment_time_utc TEXT
        );
        """
    )

    connection.commit()
    connection.close()


initialize_database()


# ============================================================
# JOB HELPERS
# ============================================================

def create_job_id():

    timestamp = datetime.now(
        timezone.utc
    ).strftime("%Y%m%d-%H%M%S")

    suffix = uuid.uuid4().hex[:6].upper()

    return f"JOB-{timestamp}-{suffix}"


def job_directory(job_id: str):

    directory = UPLOAD_DIR / job_id

    directory.mkdir(
        parents=True,
        exist_ok=True
    )

    return directory


def save_job_metadata(
    job_id: str,
    metadata: dict
):

    path = job_directory(job_id) / "job.json"

    path.write_text(
        json.dumps(
            metadata,
            indent=2,
            default=str
        ),
        encoding="utf-8"
    )


def load_job_metadata(job_id: str):

    path = UPLOAD_DIR / job_id / "job.json"

    if not path.exists():
        return None

    return json.loads(
        path.read_text(
            encoding="utf-8"
        )
    )


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():

    return {
        "service": "ArborVision API",
        "version": "11.0.0",
        "mode": "RECORDED_VIDEO_ANALYSIS",
        "live_camera": False,
        "status": "ONLINE",
    }


# ============================================================
# HEALTH
# ============================================================

@app.get("/api/health")
def health():

    try:

        connection = get_db()

        connection.execute(
            "SELECT 1"
        )

        connection.close()

        database_status = "CONNECTED"

    except Exception:

        database_status = "ERROR"

    return {
        "status": "ONLINE",
        "service": "ArborVision API",
        "database": database_status,
    }


@app.get("/api/system/connections")
def system_connections():
    """Return measured health for services this local installation uses."""
    checks = []

    def record_check(service_id, name, endpoint, check, unavailable_detail):
        started = time.perf_counter()
        try:
            detail, status = check()
        except Exception as exc:
            detail, status = str(exc), "OFFLINE"
        checks.append({
            "id": service_id,
            "name": name,
            "endpoint": endpoint,
            "status": status,
            "latency_ms": round((time.perf_counter() - started) * 1000, 1),
            "detail": detail or unavailable_detail,
        })

    def check_database():
        connection = get_db()
        try:
            tree_count = connection.execute("SELECT COUNT(*) FROM trees").fetchone()[0]
            area_count = connection.execute("SELECT COUNT(*) FROM areas").fetchone()[0]
        finally:
            connection.close()
        return f"Connected · {tree_count} trees across {area_count} areas", "CONNECTED"

    def check_model():
        exists = MODEL_PATH.is_file()
        return ("Model weights ready" if exists else "Model weights file is missing",
                "CONNECTED" if exists else "OFFLINE")

    def check_video_runtime():
        ready = all(importlib.util.find_spec(name) is not None for name in ("cv2", "ultralytics"))
        tracker_ready = (BACKEND_DIR / "arborvision_bytetrack.yaml").is_file()
        ready = ready and tracker_ready and MODEL_PATH.is_file()
        return ("YOLOv8, OpenCV and ByteTrack are ready" if ready else "Video processing dependencies are incomplete",
                "CONNECTED" if ready else "OFFLINE")

    def check_storage():
        ready = UPLOAD_DIR.is_dir() and PROCESSED_DIR.is_dir() and os.access(UPLOAD_DIR, os.W_OK)
        return ("Upload and processed folders are writable" if ready else "Storage folders are unavailable or read-only",
                "CONNECTED" if ready else "OFFLINE")

    def check_wind_service():
        query = urlencode({"latitude": 19.11, "longitude": 72.91, "current": "wind_speed_10m"})
        response = requests.get(
            f"https://api.open-meteo.com/v1/forecast?{query}",
            headers={"User-Agent": "ArborVision/1.0"},
            timeout=3,
        )
        response.raise_for_status()
        return (f"Open-Meteo responded · HTTP {response.status_code}", "CONNECTED")

    def check_gpx():
        return "GPX parser is available", "CONNECTED"

    record_check("database", "Tree Database", str(DATABASE_PATH), check_database, "SQLite unavailable")
    record_check("ai-model", "YOLOv8 Model", str(MODEL_PATH), check_model, "Model unavailable")
    record_check("video", "Video + ByteTrack", str(BACKEND_DIR), check_video_runtime, "Video runtime unavailable")
    record_check("gpx", "GPS / GPX Parser", "Python XML parser", check_gpx, "GPX parser unavailable")
    record_check("storage", "Survey File Storage", str(UPLOAD_DIR), check_storage, "Storage unavailable")
    record_check("wind", "Open-Meteo Wind Service", "api.open-meteo.com", check_wind_service, "Wind service unavailable")
    checks.append({
        "id": "camera-network",
        "name": "Live Camera Network",
        "endpoint": "Not configured",
        "status": "NOT_CONFIGURED",
        "latency_ms": None,
        "detail": "This installation analyzes uploaded recordings; live camera feeds are not configured.",
    })
    return {
        "checked_at_utc": datetime.now(timezone.utc).isoformat(),
        "connections": checks,
    }


# ============================================================
# DASHBOARD SUMMARY
# ============================================================

@app.get("/api/dashboard/summary")
def dashboard_summary():

    connection = get_db()

    total_trees = connection.execute(
        "SELECT COUNT(*) FROM trees"
    ).fetchone()[0]

    total_areas = connection.execute(
        "SELECT COUNT(*) FROM areas"
    ).fetchone()[0]

    high = connection.execute(
        """
        SELECT COUNT(*) FROM (
            SELECT risk_level FROM risk_assessments r
            WHERE risk_id = (SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = r.tree_id)
        ) WHERE risk_level IN ('HIGH', 'CRITICAL')
        """
    ).fetchone()[0]

    medium = connection.execute(
        """
        SELECT COUNT(*) FROM (
            SELECT risk_level FROM risk_assessments r
            WHERE risk_id = (SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = r.tree_id)
        ) WHERE risk_level = 'MEDIUM'
        """
    ).fetchone()[0]

    low = connection.execute(
        """
        SELECT COUNT(*) FROM (
            SELECT risk_level FROM risk_assessments r
            WHERE risk_id = (SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = r.tree_id)
        ) WHERE risk_level = 'LOW'
        """
    ).fetchone()[0]

    connection.close()

    return {
        "total_trees": total_trees,
        "total_areas": total_areas,
        "risk": {
            "high": high,
            "medium": medium,
            "low": low,
        },
        "system_status": "OPERATIONAL",
    }


# ============================================================
# AREAS
# ============================================================

@app.get("/api/areas")
def get_areas():

    connection = get_db()

    rows = connection.execute(
        """
        SELECT
            a.area_id,
            a.area_name,
            a.area_type,
            a.status,
            COUNT(t.tree_id) AS tree_count
        FROM areas a
        LEFT JOIN trees t
            ON a.area_id = t.area_id
        GROUP BY
            a.area_id,
            a.area_name,
            a.area_type,
            a.status
        ORDER BY a.area_id
        """
    ).fetchall()

    connection.close()

    return {
        "count": len(rows),
        "areas": [dict(row) for row in rows],
    }


# ============================================================
# SINGLE AREA
# ============================================================

@app.get("/api/areas/{area_id}")
def get_area(area_id: str):

    connection = get_db()

    row = connection.execute(
        """
        SELECT
            a.area_id,
            a.area_name,
            a.area_type,
            a.status,
            COUNT(t.tree_id) AS tree_count
        FROM areas a
        LEFT JOIN trees t
            ON a.area_id = t.area_id
        WHERE a.area_id = ?
        GROUP BY
            a.area_id,
            a.area_name,
            a.area_type,
            a.status
        """,
        (area_id,)
    ).fetchone()

    connection.close()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Area not found"
        )

    return dict(row)


# ============================================================
# TREES IN AREA
# ============================================================

@app.get("/api/areas/{area_id}/trees")
def get_area_trees(area_id: str):

    connection = get_db()

    rows = connection.execute(
        """
        SELECT
            t.tree_id,
            t.track_id,
            t.area_id,
            t.latitude,
            t.longitude,
            t.coordinate_status,
            t.condition,
            t.record_status,
            t.source_date,
            t.data_version,

            e.wind_speed_kmh,
            e.wind_gust_kmh,
            e.wind_direction_degrees,
            e.wind_source,
            e.wind_observation_time_utc
                AS wind_observation_time_utc,

            r.risk_score,
            r.risk_level,
            r.risk_status,
            r.assessment_time_utc

        FROM trees t

        LEFT JOIN environmental_data e
            ON e.environmental_id = (
                SELECT MAX(e2.environmental_id) FROM environmental_data e2 WHERE e2.tree_id = t.tree_id
            )

        LEFT JOIN risk_assessments r
            ON r.risk_id = (
                SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = t.tree_id
            )

        WHERE t.area_id = ?

        ORDER BY t.tree_id
        """,
        (area_id,)
    ).fetchall()

    connection.close()

    return {
        "area_id": area_id,
        "count": len(rows),
        "trees": [dict(row) for row in rows],
    }


# ============================================================
# SINGLE TREE
# ============================================================

@app.get("/api/trees/{tree_id}")
def get_tree(tree_id: str):

    connection = get_db()

    row = connection.execute(
        """
        SELECT
            t.tree_id,
            t.track_id,
            t.area_id,
            t.latitude,
            t.longitude,
            t.coordinate_status,
            t.condition,
            t.record_status,
            t.source_date,
            t.data_version,

            e.wind_speed_kmh,
            e.wind_gust_kmh,
            e.wind_direction_degrees,
            e.wind_source,
            e.wind_observation_time_utc
                AS wind_observation_time_utc,

            r.risk_score,
            r.risk_level,
            r.risk_status,
            r.assessment_time_utc

        FROM trees t

        LEFT JOIN environmental_data e
            ON e.environmental_id = (
                SELECT MAX(e2.environmental_id) FROM environmental_data e2 WHERE e2.tree_id = t.tree_id
            )

        LEFT JOIN risk_assessments r
            ON r.risk_id = (
                SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = t.tree_id
            )

        WHERE t.tree_id = ?
        """,
        (tree_id,)
    ).fetchone()

    connection.close()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Tree not found"
        )

    return {
        "tree": dict(row)
    }


@app.post("/api/trees")
def create_tree(tree: TreeCreate):
    connection = get_db()
    area = connection.execute("SELECT area_id FROM areas WHERE area_id = ?", (tree.area_id,)).fetchone()
    if area is None:
        connection.close()
        raise HTTPException(status_code=404, detail="Area not found")

    tree_id = tree.tree_id.strip() if tree.tree_id else f"MANUAL-{uuid.uuid4().hex[:10].upper()}"
    now = datetime.now(timezone.utc).isoformat()
    try:
        connection.execute(
            """INSERT INTO trees (tree_id, track_id, area_id, latitude, longitude,
                   coordinate_status, condition, record_status, source_date, data_version)
               VALUES (?, NULL, ?, ?, ?, 'MANUAL', ?, 'ACTIVE', ?, '1.0')""",
            (tree_id, tree.area_id, tree.latitude, tree.longitude, tree.condition.strip().upper(), now),
        )
        connection.execute(
            """INSERT INTO risk_assessments (tree_id, risk_score, risk_level, risk_status, assessment_time_utc)
               VALUES (?, NULL, 'UNKNOWN', 'NOT_ASSESSED', ?)""",
            (tree_id, now),
        )
        connection.commit()
    except sqlite3.IntegrityError as exc:
        connection.rollback()
        raise HTTPException(status_code=409, detail="Tree ID already exists") from exc
    finally:
        connection.close()
    return {"tree_id": tree_id, "status": "CREATED"}


# ============================================================
# ALERTS
# ============================================================

@app.get("/api/alerts")
def get_alerts():

    connection = get_db()

    rows = connection.execute(
        """
        SELECT
            t.tree_id,
            t.area_id,
            t.latitude,
            t.longitude,
            t.condition,

            r.risk_score,
            r.risk_level,
            r.risk_status

        FROM trees t

        INNER JOIN risk_assessments r
            ON r.risk_id = (
                SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = t.tree_id
            )

        WHERE r.risk_level IN (
            'HIGH',
            'CRITICAL'
        )

        ORDER BY
            r.risk_score DESC,
            t.tree_id
        """
    ).fetchall()

    connection.close()

    return {
        "count": len(rows),
        "alerts": [dict(row) for row in rows],
    }


# ============================================================
# AREA RISK SUMMARY
# ============================================================

@app.get("/api/areas/{area_id}/risk-summary")
def get_area_risk_summary(area_id: str):

    connection = get_db()

    rows = connection.execute(
        """
        SELECT
            r.risk_level,
            COUNT(*) AS count

        FROM trees t

        LEFT JOIN risk_assessments r
            ON r.risk_id = (
                SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id = t.tree_id
            )

        WHERE t.area_id = ?

        GROUP BY r.risk_level
        """,
        (area_id,)
    ).fetchall()

    total = 0
    high = 0
    medium = 0
    low = 0

    for row in rows:

        level = row["risk_level"]
        count = row["count"] or 0

        total += count

        if level in {"HIGH", "CRITICAL"}:
            high = count

        elif level == "MEDIUM":
            medium = count

        elif level == "LOW":
            low = count

    connection.close()

    return {
        "area_id": area_id,
        "summary": {
            "total_trees": total,
            "high": high,
            "medium": medium,
            "low": low,
        },
    }


# ============================================================
# CREATE ANALYSIS JOB
# ============================================================

@app.post("/api/jobs")
async def create_analysis_job(
    video: UploadFile = File(...),
    gpx: UploadFile = File(...)
):

    video_name = video.filename or ""

    video_extension = (
        Path(video_name)
        .suffix
        .lower()
    )

    if video_extension not in VIDEO_EXTENSIONS:

        raise HTTPException(
            status_code=400,
            detail="Unsupported video format. Use MP4, MOV, AVI or MKV."
        )

    gpx_name = gpx.filename or ""

    gpx_extension = (
        Path(gpx_name)
        .suffix
        .lower()
    )

    if gpx_extension != GPX_EXTENSION:

        raise HTTPException(
            status_code=400,
            detail="GPS file must be a GPX file."
        )

    job_id = create_job_id()

    directory = job_directory(job_id)

    video_path = (
        directory /
        f"input_video{video_extension}"
    )

    gpx_path = (
        directory /
        "input_gps.gpx"
    )

    with video_path.open("wb") as output:

        shutil.copyfileobj(
            video.file,
            output
        )

    with gpx_path.open("wb") as output:

        shutil.copyfileobj(
            gpx.file,
            output
        )

    created_at = datetime.now(
        timezone.utc
    ).isoformat()

    metadata = {

        "job_id": job_id,

        "created_at_utc": created_at,

        "status": "READY_FOR_PROCESSING",

        "mode": "RECORDED_VIDEO_ANALYSIS",

        "input": {

            "video": {
                "filename": video_name,
                "stored_as": video_path.name,
                "size_bytes": video_path.stat().st_size,
            },

            "gpx": {
                "filename": gpx_name,
                "stored_as": gpx_path.name,
                "size_bytes": gpx_path.stat().st_size,
            },
        },

        "processing": {

            "yolo_v4": "PENDING",
            "bytetrack": "PENDING",
            "gps_sync": "PENDING",
            "gps_projection": "PENDING",
            "wind": "PENDING",
            "risk": "PENDING",
            "database": "PENDING",
            "detection_video": "PENDING",
        },

        "results": {

            "detections": 0,
            "tracks": 0,
            "reliable_tracks": 0,
            "trees": 0,
            "alerts": 0,
        },

        "outputs": {

            "detection_video": None,
            "tracking_csv": None,
            "gps_output": None,
            "risk_output": None,
        },
    }

    save_job_metadata(
        job_id,
        metadata
    )

    # Start the AI worker in the background.
    # The API response remains immediate while processing continues.
    from arborvision_worker import process_job

    threading.Thread(
        target=process_job,
        args=(job_id,),
        daemon=True,
    ).start()

    return {

        "status": "CREATED",

        "job_id": job_id,

        "job_status": "READY_FOR_PROCESSING",

        "message": "Analysis job created successfully.",

        "input": {
            "video": video_name,
            "gpx": gpx_name,
        },
    }


# ============================================================
# GET SINGLE JOB
# ============================================================

@app.get("/api/jobs/{job_id}")
def get_analysis_job(job_id: str):

    metadata = load_job_metadata(job_id)

    if metadata is None:

        raise HTTPException(
            status_code=404,
            detail="Analysis job not found"
        )

    return metadata


@app.get("/api/jobs/{job_id}/video")
def get_analysis_video(job_id: str):

    metadata = load_job_metadata(job_id)
    if metadata is None:
        raise HTTPException(status_code=404, detail="Analysis job not found")

    video_path = UPLOAD_DIR / job_id / "yolo_tracking.webm"
    if not video_path.is_file():
        raise HTTPException(status_code=404, detail="Processed video is not ready")

    return FileResponse(
        video_path,
        media_type="video/webm",
        filename=f"{job_id}-yolo-tracking.webm",
    )


@app.get("/api/jobs/{job_id}/risk")
def get_job_risk_output(job_id: str):
    if load_job_metadata(job_id) is None:
        raise HTTPException(status_code=404, detail="Analysis job not found")
    output_path = UPLOAD_DIR / job_id / "risk_assessments.csv"
    if not output_path.is_file():
        raise HTTPException(status_code=404, detail="Risk output is not ready")
    return FileResponse(output_path, media_type="text/csv", filename=f"{job_id}-risk-assessments.csv")


@app.get("/api/jobs/{job_id}/tracking")
def get_job_tracking_output(job_id: str):
    if load_job_metadata(job_id) is None:
        raise HTTPException(status_code=404, detail="Analysis job not found")
    output_path = UPLOAD_DIR / job_id / "ai_gps_detections.csv"
    if not output_path.is_file():
        raise HTTPException(status_code=404, detail="Tracking output is not ready")
    return FileResponse(output_path, media_type="text/csv", filename=f"{job_id}-gps-detections.csv")


# ============================================================
# GET ALL JOBS
# ============================================================

@app.get("/api/jobs")
def get_analysis_jobs():

    jobs = []

    if not UPLOAD_DIR.exists():

        return {
            "count": 0,
            "jobs": []
        }

    for directory in sorted(
        UPLOAD_DIR.iterdir(),
        reverse=True
    ):

        if not directory.is_dir():
            continue

        metadata_path = directory / "job.json"

        if not metadata_path.exists():
            continue

        try:

            metadata = json.loads(
                metadata_path.read_text(
                    encoding="utf-8"
                )
            )

            jobs.append(metadata)

        except Exception:

            continue

    return {
        "count": len(jobs),
        "jobs": jobs,
    }


# ============================================================
# DELETE JOB
# ============================================================

@app.delete("/api/jobs/{job_id}")
def delete_analysis_job(job_id: str):

    directory = UPLOAD_DIR / job_id

    if not directory.exists():

        raise HTTPException(
            status_code=404,
            detail="Analysis job not found"
        )

    shutil.rmtree(directory)

    return {
        "status": "DELETED",
        "job_id": job_id,
    }


# ============================================================
# SYSTEM INFORMATION
# ============================================================

@app.get("/api/system/info")
def system_info():

    return {

        "system": "ArborVision",

        "api_version": "11.0.0",

        "mode": "RECORDED_VIDEO_ANALYSIS",

        "live_camera": False,

        "model": {

            "name": "ArborVision V4",

            "framework": "YOLOv8",

            "tracking": "ByteTrack",
        },

        "storage": {

            "database": str(
                DATABASE_PATH
            ),

            "upload_directory": str(
                UPLOAD_DIR
            ),

            "processed_directory": str(
                PROCESSED_DIR
            ),
        },

        "status": "OPERATIONAL",
    }


# ============================================================
# SERVER
# ============================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000
    )

