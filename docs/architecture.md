# Architecture and workflow

## Components

| Component | Location | Role |
| --- | --- | --- |
| React UI | `src/` | Dashboard screens, forms, maps, job status, and result links. Vite serves it in development. |
| API client | `src/services/api.ts` | Calls the local API; the base URL can be set with `VITE_API_BASE_URL`. |
| FastAPI service | `backend/arborvision_api.py` | Creates local storage, initializes SQLite tables, serves dashboard data, accepts tree records and video/GPX uploads, and starts analysis jobs. |
| Analysis worker | `backend/arborvision_worker.py` | Loads external YOLO weights, tracks detections, synchronizes detections with GPX timestamps/coordinates, retrieves historical wind where possible, and writes results. |
| Local state | `~/ArborVision/backend/arborvision.db` | Tree, area, survey, environmental, and risk records. Created by the API; not shipped. |
| Job files | `~/ArborVision/control_room/uploads/<job-id>/` | Uploaded source files, metadata, and generated results. Keep private. |

## Request and processing flow

```mermaid
sequenceDiagram
  participant User
  participant UI as React dashboard
  participant API as FastAPI
  participant Worker as Analysis worker
  participant DB as SQLite
  User->>UI: Select video and GPX
  UI->>API: POST /api/jobs (multipart upload)
  API->>API: Save inputs and job metadata
  API-->>UI: Return job ID
  API->>Worker: Start background processing
  Worker->>Worker: YOLO inference and ByteTrack
  Worker->>Worker: Match frame times to GPX positions
  Worker->>Worker: Request historical wind when coordinates/time exist
  Worker->>DB: Save tree, environmental, and screening records
  Worker->>API: Write annotated video, CSV, and status metadata
  UI->>API: Poll job status and fetch results
  API-->>UI: Status, records, and output URLs
```

## API areas

The current service exposes health/system information, dashboard summaries, areas and their trees, individual tree records, alerts, area risk summaries, and analysis job creation/status/output routes. The OpenAPI page is available from a running local service at `/docs`.

## Operational boundaries

- The API and worker use a fixed `Path.home() / "ArborVision"` storage root and a fixed model filename. Clone the repository into that home-folder path unless the source is changed.
- The worker supports GPX 1.0 track-point namespaces in the current source.
- External wind lookups use Open-Meteo historical data; map tiles come from OpenStreetMap.
- The API has no authentication. The UI login is a mock interaction, not a security boundary.
- Risk scores are heuristic screening values and must not be treated as certified assessments.
- Model weights, input footage, GPS routes, database files, and generated outputs are runtime data and remain outside version control.

