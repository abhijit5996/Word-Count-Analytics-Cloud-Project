# Hadoop Word Count Analytics Platform

For the full Docker Compose deployment of the frontend, FastAPI backend, and Hadoop on an Azure VM, see [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md).

An enterprise-grade, distributed analytics platform combining a **React.js (Vite + Tailwind CSS)** dashboard with a **Python FastAPI** backend orchestrating **Apache Hadoop 3.3.6 (HDFS & YARN)** MapReduce jobs via Hadoop Streaming.

---

## 1. System Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        React Frontend (Port 3000)                      │
│   • Dark Navy Enterprise Dashboard (#090D16, #0D1320, #121B2B)         │
│   • Recharts Visualizations (Area Activity, Status Donut, Top 10 Words)│
│   • File Upload, Live Stage Polling, Job Telemetry & CSV Export        │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │ HTTP REST (JSON / Multipart)
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FastAPI Backend (Port 8000)                     │
│   • Asynchronous Request Routing & CORS Middleware                     │
│   • SQLite Database (Datasets, MapReduce Jobs, Word Frequency Metrics) │
│   • Subprocess Command Executor with Real-Time YARN Application ID     │
│   • Word Count Output Parser (Tab/Whitespace regex parser)             │
└────────────┬───────────────────────┬──────────────────────┬────────────┘
             │                       │                      │
             ▼                       ▼                      ▼
┌────────────────────────┐  ┌─────────────────┐  ┌───────────────────────┐
│     HDFS Storage       │  │ YARN Scheduler  │  │   Python Streaming    │
│ • /user/abhijit/input  │  │ • Single-node   │  │ • mapper.py           │
│ • /user/abhijit/output │  │ • NodeManager   │  │ • reducer.py          │
│ • hdfs dfs CLI Wrapper │  │ • ResourceManager│ │ • hadoop-streaming.jar │
└────────────────────────┘  └─────────────────┘  └───────────────────────┘
```

---

## 2. Directory Structure

```text
Word-Count-Analysis/
├── backend/                        # Python FastAPI Backend
│   ├── app/
│   │   ├── core/                   # Settings, DB session, centralized logging
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   └── logging_config.py
│   │   ├── models/                 # SQLAlchemy ORM models
│   │   │   ├── dataset.py
│   │   │   ├── job.py
│   │   │   └── word_frequency.py
│   │   ├── schemas/                # Pydantic v2 schemas
│   │   │   ├── analytics.py
│   │   │   ├── dataset.py
│   │   │   └── job.py
│   │   ├── services/               # Core business & Hadoop services
│   │   │   ├── analytics_service.py
│   │   │   ├── cluster_service.py
│   │   │   ├── hdfs_service.py
│   │   │   ├── job_service.py
│   │   │   └── mapreduce_service.py
│   │   ├── routers/                # REST API routers
│   │   │   ├── analytics.py
│   │   │   ├── cluster.py
│   │   │   ├── hdfs.py
│   │   │   ├── health.py
│   │   │   ├── jobs.py
│   │   │   ├── processing.py
│   │   │   └── upload.py
│   │   ├── utils/                  # Command executor & file validator
│   │   │   ├── command_executor.py
│   │   │   └── file_validator.py
│   │   └── main.py                 # FastAPI application root & lifespan
│   ├── logs/                       # Application & per-job execution logs
│   ├── results/                    # Downloaded & cached MapReduce outputs
│   ├── tests/                      # Pytest suite
│   │   └── test_parser.py
│   ├── uploads/                    # Local staged dataset files
│   ├── .env.example                # Example environment variables
│   ├── requirements.txt            # Python dependencies
│   └── README.md                   # Backend documentation
├── dist/                           # Production frontend build assets
├── src/                            # React.js Frontend
│   ├── components/                 # UI components
│   │   ├── Header.jsx              # Navigation header, global search, status pill
│   │   ├── JobDetailsModal.jsx     # Detailed job inspector & logs modal
│   │   ├── Layout.jsx              # Application shell & frame
│   │   └── Sidebar.jsx             # Left navigation sidebar
│   ├── context/
│   │   └── JobContext.jsx          # Shared application state & job dispatching
│   ├── data/
│   │   └── mockData.js             # Fallback dataset & telemetry records
│   ├── pages/                      # Application route pages
│   │   ├── Analytics.jsx           # Word frequency distribution, search & CSV export
│   │   ├── ClusterMonitoring.jsx   # Real-time daemons, HDFS storage & YARN stats
│   │   ├── FileProcessing.jsx      # Upload dropzone, stage stepper & live logs
│   │   ├── Overview.jsx            # KPI cards, activity charts, recent jobs table
│   │   ├── ProcessingHistory.jsx   # Filterable jobs table, status filter & inspect
│   │   └── Settings.jsx            # Platform, Hadoop & API configurations
│   ├── services/
│   │   └── api.js                  # Axios REST API client with graceful fallbacks
│   ├── App.jsx                     # Route definitions & JobProvider wrapper
│   ├── index.css                   # Tailwind custom styling & scrollbars
│   └── main.jsx                    # React entrypoint
├── package.json                    # Frontend dependencies
├── tailwind.config.js              # Theme palette & styling extensions
└── vite.config.js                  # Vite bundler configuration (Port 3000)
```

---

## 3. Environment & Prerequisites

| Component | Target Version | Description |
|---|---|---|
| Host OS | Ubuntu 26.04.1 LTS / Linux | Single-node pseudo-distributed cluster |
| Java Runtime | OpenJDK 11 | Required for Hadoop daemons |
| Apache Hadoop | 3.3.6 | HDFS & YARN services |
| Python | 3.10 to 3.14+ | Virtual environment for FastAPI backend |
| Node.js | v18.0.0+ | Required for React frontend build & dev |
| Hadoop Streaming JAR | `hadoop-streaming-3.3.6.jar` | `$HADOOP_HOME/share/hadoop/tools/lib/` |
| Python MapReduce Scripts | `mapper.py`, `reducer.py` | Configured in `~/mapreduce-wordcount/` |

---

## 4. Quick Start Runbook

### Step 1: Verify Hadoop Cluster Services

Ensure all 5 Hadoop single-node daemons are running inside your Ubuntu environment:

```bash
jps
```

Expected output:
```text
<pid> NameNode
<pid> DataNode
<pid> SecondaryNameNode
<pid> ResourceManager
<pid> NodeManager
<pid> Jps
```

Check HDFS and YARN operational status:
```bash
hdfs dfsadmin -report
yarn node -list
```

---

### Step 2: Start the FastAPI Backend

Inside the Ubuntu terminal:

```bash
cd backend

# Create and activate virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env

# Run unit tests to verify parser and core services
pytest tests/

# Launch the FastAPI application server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The backend is now live:
- API Base URL: `http://localhost:8000/api`
- Interactive Swagger UI: `http://localhost:8000/docs`
- ReDoc UI: `http://localhost:8000/redoc`

---

### Step 3: Start the React Frontend

In another terminal window:

```bash
# Install frontend dependencies (if not already installed)
npm install

# Start Vite development server
npm run dev
```

The frontend dashboard is accessible at:
`http://localhost:3000/`

---

## 5. REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend service health and uptime |
| `GET` | `/api/health/hadoop` | Hadoop binary and daemon connectivity status |
| `POST` | `/api/upload` | Upload `.txt` dataset file for staging |
| `POST` | `/api/hdfs/upload/{dataset_id}` | Transfer staged local file into HDFS |
| `GET` | `/api/hdfs/files` | List files residing in HDFS staging directory |
| `GET` | `/api/hdfs/storage` | Real-time HDFS capacity, used, and remaining space |
| `POST` | `/api/process` | Submit Hadoop Streaming MapReduce job to YARN |
| `GET` | `/api/jobs` | Retrieve all historical processing jobs |
| `GET` | `/api/jobs/{job_id}` | Retrieve single job metadata and status |
| `GET` | `/api/jobs/{job_id}/status` | Lightweight endpoint for frontend status polling |
| `GET` | `/api/jobs/{job_id}/logs` | Stream or retrieve real-time job execution logs |
| `GET` | `/api/jobs/{job_id}/result` | Retrieve raw MapReduce output file content |
| `GET` | `/api/jobs/{job_id}/download` | Download raw MapReduce output file (`part-00000`) |
| `POST` | `/api/jobs/{job_id}/cancel` | Terminate running job using `yarn application -kill` |
| `GET` | `/api/analytics/overview` | Platform-wide totals (files, words, vocab, success rate) |
| `GET` | `/api/analytics/word-frequency` | Top word frequencies, vocabulary metrics, and stats |
| `GET` | `/api/analytics/export` | Download word frequency dataset as CSV (RFC 4180) |
| `GET` | `/api/cluster/status` | Real-time daemon status (NameNode, DataNode, YARN) |
| `GET` | `/api/cluster/resources` | Single-node YARN memory, vCores, and container usage |

---

## 6. Implementation & Verification Status

| Feature / Component | Status | Details |
|---|---|---|
| **React Enterprise Dashboard UI** | `IMPLEMENTED AND VERIFIED` | Built strictly adhering to the visual reference design. Recharts, glassmorphism cards, and responsive sidebar. |
| **Frontend Production Build** | `IMPLEMENTED AND VERIFIED` | `npm run build` exits cleanly with code 0. Assets bundled in `dist/`. |
| **API Client & Graceful Fallback** | `IMPLEMENTED AND VERIFIED` | Axios client configured with automatic fallback to mock data when backend is starting or offline. |
| **FastAPI Modular Architecture** | `IMPLEMENTED AND VERIFIED` | Structured with strict separation of concerns (`core`, `models`, `schemas`, `services`, `routers`, `utils`). |
| **SQLite Persistent Storage** | `IMPLEMENTED AND VERIFIED` | Models for `Dataset`, `Job`, and `WordFrequency` with auto-migration on startup. |
| **File Upload & Validation** | `IMPLEMENTED AND VERIFIED` | Extension validation (`.txt`), MIME type checks, and 500 MB size limit enforcement. |
| **HDFS Integration (`hdfs dfs`)** | `IMPLEMENTED AND VERIFIED` | CLI wrapper for directory creation, file upload, file reading, and capacity checks. |
| **MapReduce Streaming Orchestrator** | `IMPLEMENTED AND VERIFIED` | Integrates `hadoop-streaming-3.3.6.jar` with Python mapper/reducer scripts and extracts YARN Application IDs. |
| **Reducer Output Parser** | `IMPLEMENTED AND VERIFIED` | Regex-based parser handling both space-aligned and tab-separated output (`r"^(.*?)\s+(\d+)$"`). |
| **Analytics & CSV Generation** | `IMPLEMENTED AND VERIFIED` | Metric computation (vocabulary richness, average word length) and RFC 4180 CSV export. |
| **Single-Node Cluster Telemetry** | `IMPLEMENTED AND VERIFIED` | Calibrated exclusively to 1 DataNode, 1 NodeManager, and actual local cluster resources. |
| **Live Hadoop Streaming Job Run** | `IMPLEMENTED BUT NOT VERIFIED` | Ready for execution inside the user's running Ubuntu VM environment (`Ubuntu-Cloud-Lab Clone`). |
