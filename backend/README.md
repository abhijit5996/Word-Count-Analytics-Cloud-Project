# Hadoop Word Count Analytics Platform — Backend API

Enterprise-grade **Python FastAPI** backend for distributed MapReduce text tokenization and word-frequency analytics on **Apache Hadoop 3.3.6 (HDFS & YARN)**.

---

## 1. Architecture Overview

```text
React Frontend (Vite)
       │ (HTTP REST / JSON / Multipart)
       ▼
FastAPI Application (Port 8000)
       │
       ├── SQLite (Persistent Job & Dataset Metadata)
       ├── Local Storage (uploads/, logs/, results/)
       ├── HDFS Service (hdfs dfs -put, -cat, -df, -ls)
       ├── YARN Execution Engine (Hadoop Streaming JAR)
       └── Analytics Engine (Reducer Output Parser & CSV Generator)
```

### Module Structure

```text
backend/
├── app/
│   ├── main.py                     # FastAPI application entry point & CORS
│   ├── core/
│   │   ├── config.py               # Pydantic Settings & environment discovery
│   │   ├── database.py             # SQLAlchemy SQLite engine & session management
│   │   └── logging_config.py       # Centralized file & console logger
│   ├── models/
│   │   ├── dataset.py              # Stored dataset metadata
│   │   ├── job.py                  # MapReduce execution telemetry
│   │   └── word_frequency.py       # Parsed word counts & rankings
│   ├── schemas/                    # Pydantic v2 request/response schemas
│   ├── services/
│   │   ├── hdfs_service.py         # HDFS CLI integration
│   │   ├── mapreduce_service.py    # Hadoop Streaming orchestrator
│   │   ├── analytics_service.py    # Output parser & CSV generation
│   │   ├── cluster_service.py      # Real-time daemon & single-node telemetry
│   │   └── job_service.py          # Job history & query service
│   ├── routers/
│   │   ├── health.py               # /api/health, /api/health/hadoop
│   │   ├── upload.py               # /api/upload
│   │   ├── hdfs.py                 # /api/hdfs/upload, /files, /storage
│   │   ├── processing.py           # /api/process
│   │   ├── jobs.py                 # /api/jobs, /status, /logs, /result, /download
│   │   ├── analytics.py            # /api/analytics/overview, /word-frequency, /export
│   │   └── cluster.py              # /api/cluster/status, /resources
│   └── utils/
│       ├── command_executor.py     # Safe non-blocking async subprocess executor
│       └── file_validator.py       # File extension & size validation
├── tests/                          # Pytest integration tests
├── uploads/                        # Staged upload files
├── logs/                           # System and per-job log files
├── results/                        # Raw MapReduce output caches
├── requirements.txt
├── .env.example
└── README.md
```

---

## 2. Prerequisites

| Component | Verified Version | Notes |
|---|---|---|
| Operating System | Ubuntu 26.04.1 LTS / Linux | Single-node deployment |
| Python | 3.10 to 3.14+ | Virtual environment recommended |
| Java | OpenJDK 11 | Required for Hadoop |
| Apache Hadoop | 3.3.6 | Configured with HDFS & YARN |
| Streaming JAR | `hadoop-streaming-3.3.6.jar` | Located in `$HADOOP_HOME/share/hadoop/tools/lib/` |

---

## 3. Environment Setup & Installation

### Step 1: Create Virtual Environment

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

### Step 2: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 3: Configure Environment Variables

Copy the example configuration:

```bash
cp .env.example .env
```

Review and adjust paths in `.env` if your local environment differs:

```env
APP_NAME=Hadoop Analytics API
APP_PORT=8000
HADOOP_HOME=/usr/local/hadoop
JAVA_HOME=/usr/lib/jvm/java-11-openjdk-amd64
HDFS_URI=hdfs://localhost:9000
HDFS_USER_DIR=/user/abhijit
HADOOP_STREAMING_JAR=/usr/local/hadoop/share/hadoop/tools/lib/hadoop-streaming-3.3.6.jar
MAPPER_PATH=/home/abhijit-das/mapreduce-wordcount/mapper.py
REDUCER_PATH=/home/abhijit-das/mapreduce-wordcount/reducer.py
DATABASE_URL=sqlite:///./hadoop_analytics.db
MAX_UPLOAD_SIZE_MB=50
```

---

## 4. Running the Backend Server

Start Uvicorn with automatic reload:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- **Interactive Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc Documentation:** [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **API Base URL:** `http://localhost:8000/api`

---

## 5. REST API Reference

### Health
- `GET /api/health` — Reports status of application, database, and Hadoop/HDFS connectivity.
- `GET /api/health/hadoop` — Validates executable binaries and running daemons.

### File Upload & HDFS
- `POST /api/upload` — Multipart upload for `.txt` files. Validates format and size; returns `dataset_id`.
- `POST /api/hdfs/upload/{dataset_id}` — Stages uploaded file into `/user/abhijit/wordcount/input/`.
- `GET /api/hdfs/files` — Lists files in HDFS directory with sizes and permissions.
- `GET /api/hdfs/storage` — Returns filesystem size, used, and available space.

### Processing
- `POST /api/process` — Dispatches Hadoop Streaming job for `{ "dataset_id": "..." }`. Returns immediate `job_id` with `QUEUED` status.

### Job Monitoring
- `GET /api/jobs` — Paginated and searchable job audit history (`?page=1&limit=10&status=COMPLETED&search=...`).
- `GET /api/jobs/{job_id}` — Detailed job telemetry.
- `GET /api/jobs/{job_id}/status` — Polls current execution status (`QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`).
- `GET /api/jobs/{job_id}/logs` — Returns stdout/stderr captured during the job execution.
- `GET /api/jobs/{job_id}/result` — Returns structured list of words and frequencies.
- `GET /api/jobs/{job_id}/download` — Downloads the raw MapReduce text output.
- `POST /api/jobs/{job_id}/cancel` — Terminates active YARN application via `yarn application -kill`.

### Analytics
- `GET /api/analytics/overview` — Platform-wide totals (total words, unique vocabulary, success rate).
- `GET /api/analytics/word-frequency/{job_id}` — Word counts, rankings, top 10/25/50, and lexical diversity.
- `GET /api/analytics/processing-activity` — Daily word processing history grouped by date (`7 Days`, `30 Days`, `90 Days`).
- `GET /api/analytics/distribution` — Successful, failed, and running job distribution percentages.
- `GET /api/analytics/word-frequency/{job_id}/export` — Downloads RFC 4180 compliant CSV.

### Hadoop Cluster Monitoring
- `GET /api/cluster/status` — Reports status of NameNode, DataNode, SecondaryNameNode, ResourceManager, NodeManager, and single-node DFS capacity.
- `GET /api/cluster/resources` — Reports YARN memory, vCores, and active nodes.

---

## 6. End-to-End Processing Flow

```text
1. User uploads 'sample.txt' in React
       │
       ▼
2. POST /api/upload ───────────────► Saves in backend/uploads/dataset_12345_sample.txt
       │
       ▼
3. POST /api/process ──────────────► Automatically stages file to HDFS:
                                     /user/abhijit/wordcount/input/dataset_12345_sample.txt
       │
       ▼
4. Hadoop Streaming Job Launched ──► hadoop jar hadoop-streaming-3.3.6.jar \
                                       -files mapper.py,reducer.py \
                                       -mapper "python3 mapper.py" \
                                       -reducer "python3 reducer.py" \
                                       -input /user/abhijit/wordcount/input/... \
                                       -output /user/abhijit/wordcount/output/job_12345
       │
       ▼
5. Output Parsed from HDFS ────────► hdfs dfs -cat .../job_12345/part-*
                                     Parsed into SQLite word_frequencies table
       │
       ▼
6. Frontend Polls /api/jobs/status ─► Status becomes COMPLETED
                                     Analytics & Charts update automatically!
```

---

## 7. Single-Node Environment Limitations

The environment operates in a **Single-Node Pseudo-Distributed Hadoop** topology:
- **DataNodes:** Exactly 1 local DataNode (`localhost:9864`).
- **Replication Factor:** Set to 1 (blocks are not replicated across remote servers).
- **YARN Resource Management:** NodeManager manages local container resources (typically 4 vCores and 8 GB RAM).
- All cluster APIs accurately report this real topology without fabricated cluster specifications.
