<p align="center">
  <img src="public/assets/logo/arborvision-logo.png" alt="ArborVision logo" width="220" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=600&size=24&pause=1300&color=2E8B57&center=true&vCenter=true&width=760&lines=Tree+monitoring%2C+with+clearer+field+insight;From+recorded+video+to+mapped+tree+data;A+green+workspace+for+arboriculture" alt="Animated text: tree monitoring with clearer field insight" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/FOCUSED_ON-URBAN_FORESTRY-2E8B57?style=for-the-badge" alt="Focused on urban forestry" />
  <img src="https://img.shields.io/badge/STACK-REACT_%2B_FASTAPI-1F6F50?style=for-the-badge" alt="React and FastAPI" />
</p>

# ArborVision 🌳

**A local tree-monitoring dashboard for reviewing tree records and analyzing recorded field video with GPS tracks.** The React dashboard connects to a FastAPI service that stores records in SQLite and runs YOLO tracking on uploaded video and GPX data.

> This repository contains the application source. It does not include private tree records, GPS traces, generated analysis output, or model weights.

[![Frontend checks](https://github.com/Aayush-gdeveloper/ArborVision-Tree-Monitoring/actions/workflows/checks.yml/badge.svg)](https://github.com/Aayush-gdeveloper/ArborVision-Tree-Monitoring/actions/workflows/checks.yml)

## What it does

- Dashboard overview of tree and area totals, risk levels, and system status.
- Tree map, database, alerts, area survey, environment, system control, and connections screens.
- Local REST API for tree records, areas, alerts, risk summaries, system status, and analysis jobs.
- Recorded video analysis using Ultralytics YOLO and ByteTrack, synchronized to a GPX route.
- Annotated video and CSV outputs, saved alongside each local analysis job.
- Risk screening that combines detected classes, model confidence, and available wind observations.

The current build processes uploaded recordings. It does not connect to live cameras. The login screen is a front-end demonstration flow and does not provide authentication or protect the API. Risk results are screening indicators, not arborist assessments.

## How the pieces fit

```mermaid
flowchart LR
  U[React + Vite dashboard] -->|HTTP / JSON and multipart uploads| A[FastAPI API]
  A --> D[(SQLite database)]
  A --> W[Background analysis worker]
  W --> M[YOLO weights supplied separately]
  W --> T[ByteTrack tracking]
  W --> G[GPX time and position synchronization]
  W --> X[Wind history lookup]
  W --> D
  W --> O[Local job outputs: video, CSV, metadata]
  U -->|reads records and job status| A
```

See [Architecture and workflow](docs/architecture.md) for responsibilities, data flow, and operational notes.

## Requirements

- Node.js 20.19+ (or 22.12+) and npm, as required by the current Vite release.
- Python 3.10+; use a version supported by the installed PyTorch and Ultralytics packages.
- A compatible YOLO model file for analysis. The project-specific weights are not in GitHub; see [Model weights](#model-weights).
- Network access for Open-Meteo historical wind lookups and OpenStreetMap map tiles. Core dashboard pages can run locally without these external services.

## Quick start

The backend currently stores its database and uploads under `~/ArborVision`, and expects the model at `~/ArborVision/backend/arborvision_v4_best.pt`. Clone the project to that location to match the paths used by the code.

```bash
git clone https://github.com/Aayush-gdeveloper/ArborVision-Tree-Monitoring.git ~/ArborVision
cd ~/ArborVision
```

### Start the API

```bash
cd ~/ArborVision/backend
python -m venv .venv

# macOS / Linux
source .venv/bin/activate

# Windows PowerShell: use this instead of the source command
# .\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn arborvision_api:app --host 127.0.0.1 --port 8000
```

On first startup, the API creates its SQLite database and local upload/output folders under `~/ArborVision`. The interactive API reference is available at `http://127.0.0.1:8000/docs`.

### Start the dashboard

In another terminal:

```bash
cd ~/ArborVision
npm ci
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). The frontend defaults to `http://127.0.0.1:8000`; set `VITE_API_BASE_URL` in a local `.env.local` file to use another API host. Do not put secrets in `VITE_*` variables: Vite exposes them to browser code.

## Model weights

The archive contained `backend/arborvision_v4_best.pt` (about 6.3 MB). It is intentionally excluded from this public source repository. Obtain the weights from their authorized owner and place the file at:

```text
~/ArborVision/backend/arborvision_v4_best.pt
```

The application expects that exact filename. The model's provenance and redistribution terms were not present in the archive, so verify those terms with the model owner before sharing or using it. `.pt` files are ignored by Git.

## Video analysis workflow

1. In Live Tracking, select a recorded video (`.mp4`, `.mov`, `.avi`, or `.mkv`) and its matching GPX file.
2. The API stores both files in a unique local job folder and starts a background worker.
3. The worker runs YOLO detections and ByteTrack, interpolates GPS positions from the GPX 1.0 track points, and associates historical wind data when available.
4. The worker writes an annotated WebM, detection/tracking CSVs, risk output, and job metadata locally. The dashboard polls job status and displays available results.

Risk levels use score bands in the current worker: LOW (<35), MEDIUM (35–59), HIGH (60–79), and CRITICAL (80+). Scores combine class points, confidence, and available wind data; they are intended only for triage.

## Local data and privacy

Uploaded videos and GPX routes can reveal people, property, and precise locations. The API writes them under `~/ArborVision/control_room/uploads/`; database records are in `~/ArborVision/backend/arborvision.db`. Keep these files local, review them before sharing, and remove them when no longer needed. Do not commit them. This API is configured for local development and has no authentication; do not expose it to an untrusted network as-is.

The supplied archive contained GPS-linked CSVs and a populated SQLite database. Those files were removed from this prepared copy. No test videos were present in the archive.

## Checks

```bash
npm ci
npm run lint
npm run build
```

GitHub Actions runs the frontend lint and build checks on pushes and pull requests. See [Contributing](CONTRIBUTING.md).

## License and third-party software

This project source is proposed under the MIT License; see [LICENSE](LICENSE). This license covers the project-authored files only. Third-party packages retain their own licenses. In particular, Ultralytics documents AGPL-3.0 and Enterprise licensing options; review its current terms and the terms for any model weights before redistribution or deployment. The included weights are not licensed or distributed by this repository.

## Technology references

- [React documentation](https://react.dev/learn)
- [Vite getting started guide](https://vite.dev/guide/)
- [FastAPI first steps](https://fastapi.tiangolo.com/tutorial/first-steps/)
- [Python SQLite interface](https://docs.python.org/3/library/sqlite3.html)
- [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro)
- [Ultralytics prediction guide](https://docs.ultralytics.com/modes/predict)
- [Ultralytics tracking and ByteTrack](https://docs.ultralytics.com/modes/track)
- [Open-Meteo historical weather API](https://open-meteo.com/en/docs/historical-weather-api)
- [Ultralytics licensing](https://www.ultralytics.com/license)
- [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright)



