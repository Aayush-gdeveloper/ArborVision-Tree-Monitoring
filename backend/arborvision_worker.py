from pathlib import Path
from datetime import datetime, timezone
import csv
import json
import sqlite3
import xml.etree.ElementTree as ET

import cv2
from ultralytics import YOLO


BASE_DIR = Path.home() / "ArborVision"
BACKEND_DIR = BASE_DIR / "backend"
MODEL_PATH = BACKEND_DIR / "arborvision_v4_best.pt"


DATABASE_PATH = BACKEND_DIR / "arborvision.db"


def save_results_to_database(job_id, metadata, rows):
    """Save unique, GPS-located tracks and survey records."""

    connection = sqlite3.connect(str(DATABASE_PATH))
    connection.row_factory = sqlite3.Row

    try:
        now = datetime.now(timezone.utc).isoformat()
        area_id = "ARBORVISION-DEMO"

        connection.execute(
            """
            INSERT OR IGNORE INTO areas
                (area_id, area_name, area_type, source, status)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                area_id,
                "ArborVision Demo Area",
                "DEMO",
                "RECORDED_VIDEO_ANALYSIS",
                "ACTIVE",
            ),
        )

        # One tree record per valid track ID.
        tracks = {}

        for row in rows:
            track_id = int(row["track_id"])

            if track_id < 0:
                continue

            lat = row.get("latitude")
            lon = row.get("longitude")

            if lat is None or lon is None:
                continue

            # Keep the first GPS-located detection for each track.
            if track_id not in tracks:
                tracks[track_id] = row

        for track_id, row in tracks.items():
            tree_id = f"{job_id}-TRACK-{track_id}"
            condition = (
                "NEEDS_INSPECTION"
                if row.get("class") == "leaning_trunk"
                else "OBSERVED"
            )

            connection.execute(
                """
                INSERT OR REPLACE INTO trees (
                    tree_id, track_id, area_id, latitude, longitude,
                    coordinate_status, condition, record_status,
                    source_date, data_version
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    tree_id,
                    track_id,
                    area_id,
                    float(row["latitude"]),
                    float(row["longitude"]),
                    "GPS_SYNCED",
                    condition,
                    "ACTIVE",
                    now,
                    "1.0",
                ),
            )

            connection.execute(
                """
                INSERT INTO risk_assessments (
                    tree_id, risk_score, risk_level,
                    risk_status, assessment_time_utc
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    tree_id,
                    None,
                    "UNKNOWN",
                    "NOT_ASSESSED",
                    now,
                ),
            )

        survey_id = job_id

        connection.execute(
            """
            INSERT OR REPLACE INTO surveys (
                survey_id, survey_date, area_id, input_source,
                gps_source, detection_model, tracking_method,
                tree_records, coordinate_status, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                survey_id,
                now,
                area_id,
                "RECORDED_VIDEO_ANALYSIS",
                "GPX",
                "YOLO",
                "ByteTrack",
                len(tracks),
                "GPS_SYNCED",
                "COMPLETED",
            ),
        )

        connection.commit()
        return len(tracks)

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()

def fetch_historical_wind(latitude, longitude, observation_date):
    """Fetch historical hourly wind data from Open-Meteo."""

    import requests

    response = requests.get(
        "https://archive-api.open-meteo.com/v1/archive",
        params={
            "latitude": latitude,
            "longitude": longitude,
            "start_date": observation_date,
            "end_date": observation_date,
            "hourly": (
                "wind_speed_10m,"
                "wind_gusts_10m,"
                "wind_direction_10m"
            ),
            "wind_speed_unit": "kmh",
            "timezone": "UTC",
        },
        timeout=30,
    )

    response.raise_for_status()

    hourly = response.json().get("hourly", {})

    if not hourly.get("time"):
        raise RuntimeError("No historical wind data returned.")

    return hourly
def save_wind_to_database(job_id, rows, hourly):
    """Save the closest historical hourly wind observation per tree."""

    connection = sqlite3.connect(str(DATABASE_PATH))

    try:
        weather_times = hourly["time"]
        saved = 0
        processed_tracks = set()

        for row in rows:
            track_id = int(row["track_id"])

            if track_id < 0 or track_id in processed_tracks:
                continue

            if (
                row.get("latitude") is None
                or row.get("longitude") is None
                or not row.get("gps_time_utc")
            ):
                continue

            processed_tracks.add(track_id)

            tree_id = f"{job_id}-TRACK-{track_id}"

            target_time = parse_time(row["gps_time_utc"])

            nearest_index = min(
                range(len(weather_times)),
                key=lambda i: abs(
                    (
                        parse_time(
                            weather_times[i] + ":00+00:00"
                        ) - target_time
                    ).total_seconds()
                ),
            )

            speed = hourly["wind_speed_10m"][nearest_index]
            gust = hourly["wind_gusts_10m"][nearest_index]
            direction = hourly["wind_direction_10m"][nearest_index]

            if speed is None and gust is None and direction is None:
                continue

            observation_time = (
                weather_times[nearest_index] + ":00+00:00"
            )

            connection.execute(
                """
                DELETE FROM environmental_data
                WHERE tree_id = ?
                  AND wind_source = 'OPEN_METEO_HISTORICAL'
                """,
                (tree_id,),
            )

            connection.execute(
                """
                INSERT INTO environmental_data (
                    tree_id,
                    wind_speed_kmh,
                    wind_gust_kmh,
                    wind_direction_degrees,
                    wind_source,
                    wind_observation_time_utc
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    tree_id,
                    speed,
                    gust,
                    direction,
                    "OPEN_METEO_HISTORICAL",
                    observation_time,
                ),
            )

            saved += 1

        connection.commit()
        return saved

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def assess_job_risk(job_id, rows):
    """Create screening scores and retain the evidence behind every component."""
    detections_by_track = {}
    for row in rows:
        track_id = int(row.get("track_id", -1))
        if track_id >= 0:
            detections_by_track.setdefault(track_id, []).append(row)

    connection = sqlite3.connect(str(DATABASE_PATH))
    now = datetime.now(timezone.utc).isoformat()
    updated = 0
    try:
        for track_id, detections in detections_by_track.items():
            tree_id = f"{job_id}-TRACK-{track_id}"
            tree = connection.execute(
                "SELECT condition FROM trees WHERE tree_id = ?", (tree_id,)
            ).fetchone()
            if tree is None:
                continue

            class_counts = {}
            for detection in detections:
                label = str(detection.get("class", "")).lower()
                class_counts[label] = class_counts.get(label, 0) + 1
            observed_class = max(class_counts, key=class_counts.get) if class_counts else ""
            confidence = max(float(item.get("confidence") or 0) for item in detections)
            wind = connection.execute(
                """SELECT wind_gust_kmh, wind_speed_kmh, wind_source, wind_observation_time_utc
                   FROM environmental_data
                   WHERE tree_id = ? ORDER BY wind_observation_time_utc DESC LIMIT 1""",
                (tree_id,),
            ).fetchone()
            gust = float(wind[0] or wind[1] or 0) if wind else 0.0

            hazard_class = observed_class in {"leaning_trunk", "fallen_tree", "split_trunk", "dead_tree"}
            class_points = 55 if hazard_class else 5
            confidence_points = round(confidence * (20 if hazard_class else 5), 2)
            wind_points = round(min(25, gust * 0.25), 2) if wind and (wind[0] is not None or wind[1] is not None) else 0
            score = min(100, round(class_points + confidence_points + wind_points))
            level = "CRITICAL" if score >= 80 else "HIGH" if score >= 60 else "MEDIUM" if score >= 35 else "LOW"
            status = "SCREENING_ONLY"
            connection.execute(
                "DELETE FROM risk_assessments WHERE tree_id = ?",
                (tree_id,),
            )
            connection.execute(
                """INSERT INTO risk_assessments (tree_id, risk_score, risk_level, risk_status, assessment_time_utc)
                   VALUES (?, ?, ?, ?, ?)""",
                (tree_id, score, level, status, now),
            )
            updated += 1
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()
    return updated


def write_job_risk_output(job_id):
    connection = sqlite3.connect(str(DATABASE_PATH))
    connection.row_factory = sqlite3.Row
    try:
        rows = connection.execute(
            """SELECT t.tree_id, t.area_id, t.condition, t.latitude, t.longitude,
                      e.wind_speed_kmh, e.wind_gust_kmh, e.wind_source,
                      e.wind_observation_time_utc, r.risk_score, r.risk_level,
                      r.risk_status, r.assessment_time_utc
               FROM trees t
               LEFT JOIN environmental_data e ON e.environmental_id = (
                   SELECT MAX(e2.environmental_id) FROM environmental_data e2 WHERE e2.tree_id=t.tree_id
               )
               JOIN risk_assessments r ON r.risk_id = (
                   SELECT MAX(r2.risk_id) FROM risk_assessments r2 WHERE r2.tree_id=t.tree_id
               )
               WHERE t.tree_id LIKE ? ORDER BY t.tree_id""",
            (f"{job_id}-TRACK-%",),
        ).fetchall()
    finally:
        connection.close()

    output = BASE_DIR / "control_room" / "uploads" / job_id / "risk_assessments.csv"
    if not rows:
        return None, []
    detection_path = output.parent / "ai_gps_detections.csv"
    detections_by_track = {}
    if detection_path.is_file():
        with detection_path.open(newline="", encoding="utf-8") as file:
            for detection in csv.DictReader(file):
                try:
                    track_id = int(detection.get("track_id", -1))
                    confidence = float(detection.get("confidence") or 0)
                except (TypeError, ValueError):
                    continue
                if track_id >= 0:
                    detections_by_track.setdefault(track_id, []).append((detection.get("class", ""), confidence))
    output_rows = []
    for row in rows:
        item = dict(row)
        track_id = int(item["tree_id"].rsplit("-TRACK-", 1)[-1])
        evidence = detections_by_track.get(track_id, [])
        class_counts = {}
        for label, _ in evidence:
            label = str(label).lower()
            class_counts[label] = class_counts.get(label, 0) + 1
        observed_class = max(class_counts, key=class_counts.get) if class_counts else "unknown"
        confidence = max((value for _, value in evidence), default=0)
        hazard_class = observed_class in {"leaning_trunk", "fallen_tree", "split_trunk", "dead_tree"}
        gust = float(item.get("wind_gust_kmh") or item.get("wind_speed_kmh") or 0)
        item["observed_class"] = observed_class
        item["detection_confidence"] = round(confidence, 4)
        item["class_points"] = 55 if hazard_class else 5
        item["confidence_points"] = round(confidence * (20 if hazard_class else 5), 2)
        item["wind_points"] = round(min(25, gust * 0.25), 2) if item.get("wind_gust_kmh") is not None or item.get("wind_speed_kmh") is not None else 0
        item["wind_evidence"] = "RECORDED" if item.get("wind_source") else "UNAVAILABLE"
        output_rows.append(item)
    with output.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(output_rows[0].keys()))
        writer.writeheader()
        writer.writerows(output_rows)
    return output, output_rows
NS = {
    "gpx": "http://www.topografix.com/GPX/1/0"
}


def load_model():
    return YOLO(str(MODEL_PATH))


def parse_time(value):
    return datetime.fromisoformat(
        value.replace("Z", "+00:00")
    ).astimezone(timezone.utc)


def read_gpx(gpx_path):
    root = ET.parse(gpx_path).getroot()
    points = []

    # Supports the GPX 1.0 format used by ArborVision_Test.gpx.
    namespace = {
        "gpx": "http://www.topografix.com/GPX/1/0"
    }

    for point in root.findall(".//gpx:trkpt", namespace):
        time_node = point.find("gpx:time", namespace)

        if time_node is None:
            continue

        points.append({
            "time": parse_time(time_node.text),
            "lat": float(point.attrib["lat"]),
            "lon": float(point.attrib["lon"]),
        })

    return points


def interpolate_gps(points, target_time):
    if not points:
        return None, None

    if target_time <= points[0]["time"]:
        return points[0]["lat"], points[0]["lon"]

    if target_time >= points[-1]["time"]:
        return points[-1]["lat"], points[-1]["lon"]

    for a, b in zip(points, points[1:]):

        if a["time"] <= target_time <= b["time"]:

            total = (
                b["time"] - a["time"]
            ).total_seconds()

            if total <= 0:
                return a["lat"], a["lon"]

            ratio = (
                target_time - a["time"]
            ).total_seconds() / total

            lat = (
                a["lat"] +
                ratio * (b["lat"] - a["lat"])
            )

            lon = (
                a["lon"] +
                ratio * (b["lon"] - a["lon"])
            )

            return lat, lon

    return None, None


def process_job(job_id):

    print(f"[ArborVision Worker] Starting job: {job_id}")

    job_dir = BASE_DIR / "control_room" / "uploads" / job_id
    metadata_path = job_dir / "job.json"

    if not metadata_path.exists():
        print(f"[ArborVision Worker] Job metadata not found: {job_id}")
        return

    with metadata_path.open() as f:
        metadata = json.load(f)

    video_name = metadata["input"]["video"]["stored_as"]

    video_path = job_dir / video_name
    gpx_path = job_dir / "input_gps.gpx"

    if not video_path.exists():
        print(f"[ArborVision Worker] Video not found: {video_path}")
        return

    if not gpx_path.exists():
        print(f"[ArborVision Worker] GPX not found: {gpx_path}")
        return

    try:

        metadata["status"] = "PROCESSING"

        metadata["processing"]["yolo_v4"] = "RUNNING"
        metadata["processing"]["bytetrack"] = "RUNNING"

        with metadata_path.open("w") as f:
            json.dump(metadata, f, indent=2)

        print("[ArborVision Worker] Loading model...")
        model = load_model()

        print("[ArborVision Worker] Reading GPX...")
        gps_points = read_gpx(gpx_path)

        if not gps_points:
            raise RuntimeError("No GPX track points found.")

        print(
            f"[ArborVision Worker] GPX points: {len(gps_points)}"
        )

        cap = cv2.VideoCapture(str(video_path))

        if not cap.isOpened():
            raise RuntimeError("Unable to open uploaded video.")

        fps = cap.get(cv2.CAP_PROP_FPS)

        if not fps or fps <= 0:
            raise RuntimeError("Invalid video FPS.")

        frame_number = 0
        rows = []
        output_video = job_dir / "yolo_tracking.webm"
        video_writer = None

        print("[ArborVision Worker] Starting YOLO + ByteTrack...")

        while True:

            ok, frame = cap.read()

            if not ok:
                break

            results = model.track(
                frame,
                conf=0.20,
                iou=0.40,
                imgsz=1088,
                tracker=str(BACKEND_DIR / "arborvision_bytetrack.yaml"),
                persist=True,
                verbose=False,
            )

            result = results[0]

            if video_writer is None:
                height, width = frame.shape[:2]
                video_writer = cv2.VideoWriter(
                    str(output_video),
                    cv2.VideoWriter_fourcc(*"VP80"),
                    fps,
                    (width, height),
                )
                if not video_writer.isOpened():
                    raise RuntimeError("Unable to create the annotated video.")

            video_writer.write(result.plot())

            if result.boxes is not None:

                boxes = result.boxes

                for i in range(len(boxes)):

                    cls = int(
                        boxes.cls[i].item()
                    )

                    confidence = float(
                        boxes.conf[i].item()
                    )

                    track_id = -1

                    if boxes.id is not None:
                        track_id = int(
                            boxes.id[i].item()
                        )

                    video_seconds = (
                        frame_number / fps
                    )

                    target_time = (
                        gps_points[0]["time"]
                        + __import__("datetime").timedelta(
                            seconds=video_seconds
                        )
                    )

                    lat, lon = interpolate_gps(
                        gps_points,
                        target_time
                    )

                    rows.append({
                        "frame": frame_number,
                        "video_time_sec": round(
                            video_seconds,
                            4
                        ),
                        "track_id": track_id,
                        "class": model.names[cls],
                        "confidence": round(
                            confidence,
                            4
                        ),
                        "latitude": lat,
                        "longitude": lon,
                        "gps_time_utc": target_time.isoformat(),
                    })

            frame_number += 1

        cap.release()
        if video_writer is not None:
            video_writer.release()

        if frame_number == 0 or video_writer is None or not output_video.is_file() or output_video.stat().st_size == 0:
            raise RuntimeError("The analysis finished without producing a playable annotated video.")
        annotated_check = cv2.VideoCapture(str(output_video))
        annotated_playable, _ = annotated_check.read()
        annotated_check.release()
        if not annotated_playable:
            raise RuntimeError("The generated annotated video could not be reopened for playback verification.")

        output_csv = job_dir / "ai_gps_detections.csv"

        with output_csv.open(
            "w",
            newline=""
        ) as f:

            writer = csv.DictWriter(
                f,
                fieldnames=[
                    "frame",
                    "video_time_sec",
                    "track_id",
                    "class",
                    "confidence",
                    "latitude",
                    "longitude",
                    "gps_time_utc",
                ],
            )

            writer.writeheader()
            writer.writerows(rows)

        
        unique_tracks = {
            row["track_id"]
            for row in rows
            if row["track_id"] >= 0
        }

        # Mark completed AI and GPS processing stages.
        metadata["processing"]["yolo_v4"] = "COMPLETED"
        metadata["processing"]["bytetrack"] = "COMPLETED"
        metadata["processing"]["gps_sync"] = "COMPLETED"
        metadata["processing"]["gps_projection"] = "COMPLETED"

        # Persist results to the existing SQLite database.
        metadata["processing"]["database"] = "RUNNING"

        with metadata_path.open("w") as f:
            json.dump(metadata, f, indent=2)

        tree_count = save_results_to_database(
            job_id,
            metadata,
            rows,
        )

        metadata["processing"]["database"] = "COMPLETED"
        metadata["results"]["trees"] = tree_count
        metadata["results"]["detections"] = len(rows)
        metadata["results"]["tracks"] = len(unique_tracks)

               # Historical wind processing
        metadata["processing"]["wind"] = "RUNNING"

        try:
            valid_rows = [
                row for row in rows
                if int(row["track_id"]) >= 0
                and row.get("latitude") is not None
                and row.get("longitude") is not None
                and row.get("gps_time_utc")
            ]

            if not valid_rows:
                metadata["processing"]["wind"] = "UNAVAILABLE"
                metadata["wind_message"] = (
                    "No GPS-located tracks available for wind association."
                )
            else:
                latitude = sum(
                    float(row["latitude"]) for row in valid_rows
                ) / len(valid_rows)

                longitude = sum(
                    float(row["longitude"]) for row in valid_rows
                ) / len(valid_rows)

                observation_dates = sorted({
                    parse_time(row["gps_time_utc"]).date().isoformat()
                    for row in valid_rows
                })

                hourly = fetch_historical_wind(
                    latitude,
                    longitude,
                    observation_dates[0],
                )

                saved_wind_records = save_wind_to_database(
                    job_id,
                    valid_rows,
                    hourly,
                )

                metadata["processing"]["wind"] = (
                    "COMPLETED"
                    if saved_wind_records > 0
                    else "UNAVAILABLE"
                )
                metadata["wind_records_saved"] = saved_wind_records

        except Exception as exc:
            metadata["processing"]["wind"] = "UNAVAILABLE"
            metadata["wind_message"] = str(exc)

        metadata["processing"]["risk"] = "RUNNING"
        metadata["processing"]["detection_video"] = "PENDING"
        metadata["status"] = "PROCESSING"

        with metadata_path.open("w") as f:
            json.dump(metadata, f, indent=2)

        assessed_trees = assess_job_risk(job_id, rows)
        risk_output, risk_records = write_job_risk_output(job_id)
        metadata["processing"]["risk"] = "COMPLETED" if assessed_trees and risk_output else "UNAVAILABLE"
        metadata["results"]["risk_assessments"] = assessed_trees
        metadata["results"]["alerts"] = sum(1 for item in risk_records if item["risk_level"] in {"HIGH", "CRITICAL"})
        metadata["risk_method"] = (
            "Explainable screening score: 55 points for a leaning/fallen/split/dead-tree class (5 otherwise), "
            "plus model confidence × 20 (× 5 otherwise), plus 0.25 points per recorded wind gust km/h "
            "(capped at 25). Missing wind adds no points and is reported as unavailable. Thresholds: "
            "LOW <35, MEDIUM 35–59, HIGH 60–79, CRITICAL 80+. Triage only; not a certified arborist assessment."
        )




        database_check = sqlite3.connect(str(DATABASE_PATH))
        try:
            database_tree_records = database_check.execute(
                "SELECT COUNT(*) FROM trees WHERE tree_id LIKE ?",
                (f"{job_id}-TRACK-%",),
            ).fetchone()[0]
            database_risk_records = database_check.execute(
                "SELECT COUNT(*) FROM risk_assessments r JOIN trees t ON t.tree_id = r.tree_id WHERE t.tree_id LIKE ?",
                (f"{job_id}-TRACK-%",),
            ).fetchone()[0]
        finally:
            database_check.close()
        tracking_file = job_dir / "ai_gps_detections.csv"
        if not tracking_file.is_file() or database_tree_records != tree_count:
            raise RuntimeError("End-to-end verification failed: tracking output or saved tree records did not match the analysis results.")

        metadata["verification"] = {
            "passed": True,
            "input_video_present": video_path.is_file(),
            "input_gpx_present": gpx_path.is_file(),
            "frames_processed": frame_number,
            "detection_rows_written": len(rows),
            "gps_matched_detections": sum(1 for row in rows if row.get("latitude") is not None and row.get("longitude") is not None),
            "tracking_output_present": tracking_file.is_file(),
            "annotated_video_playable": annotated_playable,
            "database_tree_records": database_tree_records,
            "database_risk_records": database_risk_records,
            "tree_count_matches": database_tree_records == tree_count,
        }

        metadata["outputs"]["gps_output"] = f"/api/jobs/{job_id}/tracking"
        metadata["outputs"]["tracking_csv"] = f"/api/jobs/{job_id}/tracking"
        metadata["outputs"]["risk_output"] = f"/api/jobs/{job_id}/risk" if risk_output else None
        metadata["outputs"]["detection_video"] = f"/api/jobs/{job_id}/video"
        metadata["processing"]["detection_video"] = "COMPLETED"
        metadata["status"] = "YOLO_TRACKING_COMPLETE"

        if metadata["processing"].get("yolo_v4") == "RUNNING":
            metadata["processing"]["yolo_v4"] = "COMPLETED"
        if metadata["processing"].get("bytetrack") == "RUNNING":
            metadata["processing"]["bytetrack"] = "COMPLETED"

        with metadata_path.open("w") as f:
            json.dump(metadata, f, indent=2)

        print(
            "[ArborVision Worker] COMPLETE"
        )

        print(
            f"[ArborVision Worker] "
            f"Frames: {frame_number}"
        )

        print(
            f"[ArborVision Worker] "
            f"Detections: {len(rows)}"
        )

        print(
            f"[ArborVision Worker] "
            f"Tracks: {len(unique_tracks)}"
        )

        print(
            f"[ArborVision Worker] "
            f"Output: {output_csv}"
        )

    except Exception as exc:

        metadata["status"] = "FAILED"

        metadata["error"] = str(exc)

        metadata["verification"] = {"passed": False, "message": str(exc)}
        for stage, stage_status in metadata.get("processing", {}).items():
            if stage_status == "RUNNING":
                metadata["processing"][stage] = "FAILED"

        with metadata_path.open("w") as f:
            json.dump(metadata, f, indent=2)

        print(
            f"[ArborVision Worker] FAILED: {exc}"
        )


if __name__ == "__main__":
    print("ARBORVISION AI WORKER: READY")
    print(f"Model: {MODEL_PATH}")

