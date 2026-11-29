# Docker Deployment

## Architecture

The existing React/Vite dashboard is built into a static Nginx image and deployed on the Azure VM alongside the FastAPI backend and Hadoop cluster. Caddy terminates HTTPS on the VM domain, serves the frontend, and routes the existing `/api` endpoints to FastAPI.

```text
Browser: https://<API_DOMAIN>
    └── Caddy (production profile; TLS termination)
          ├── / and frontend routes ──> React/Vite static frontend (Nginx)
          └── /api/* ────────────────> FastAPI API
                                         ├── Hadoop CLI / Hadoop Streaming 3.3.6
                                         ├── NameNode ── DataNode (persistent HDFS volumes)
                                         ├── SecondaryNameNode (persistent checkpoint volume)
                                         └── ResourceManager ── NodeManager (YARN)
```

The frontend, API, and Hadoop daemons run in separate containers on a Docker bridge network. Hadoop ports are not published on the VM. The frontend and API are bound to VM loopback ports for diagnostics; public traffic goes through Caddy on ports 80/443. The frontend uses the same-origin relative API base `/api`, so no separate frontend host or public API port is required.

This is a single-node Hadoop cluster, not a highly available or multi-worker deployment. HDFS replication is set to one. Use an Azure VM with at least 4 vCPUs and 8 GB RAM for this configuration.

## Files and services

| File/service | Purpose |
|---|---|
| [`Dockerfile`](./Dockerfile) | Multi-target builds for the React/Nginx frontend, FastAPI/Hadoop client, and Hadoop 3.3.6 daemons. |
| [`docker-compose.yml`](./docker-compose.yml) | Frontend, API, NameNode, DataNode, SecondaryNameNode, ResourceManager, NodeManager, health checks, and volumes. |
| [`docker/hadoop/conf/`](./docker/hadoop/conf/) | Hadoop core, HDFS, YARN, MapReduce, and Java configuration. |
| [`docker/hadoop/entrypoint.sh`](./docker/hadoop/entrypoint.sh) | Formats an empty NameNode volume once and starts one foreground Hadoop daemon per container. |
| [`docker/mapreduce/`](./docker/mapreduce/) | Project-local Python mapper and reducer shipped with each Streaming job. |
| [`docker/nginx.conf`](./docker/nginx.conf) | Serves the built React app and proxies local `/api` requests to FastAPI. |
| [`docker/Caddyfile`](./docker/Caddyfile) | Production HTTPS router for the frontend and FastAPI. |
| [`.dockerignore`](./.dockerignore) | Excludes credentials, VCS data, local dependencies, caches, and generated data from the build context. |
| [`.env.example`](./.env.example) | Safe Compose/application configuration template; contains no credentials. |

Compose services:

| Service | Role | Published ports |
|---|---|---|
| `frontend` | Production React/Vite build served by Nginx | `127.0.0.1:${FRONTEND_PORT:-3000}` only |
| `api` | FastAPI, Hadoop client/Streaming JAR, SQLite, uploads and result parsing | `127.0.0.1:${API_PORT:-8000}` only |
| `namenode` | HDFS metadata and RPC | None |
| `datanode` | HDFS block storage | None |
| `secondarynamenode` | HDFS checkpoints | None |
| `resourcemanager` | YARN scheduler | None |
| `nodemanager` | YARN worker and MapReduce containers | None |
| `hdfs-init` | One-shot HDFS staging-directory permissions and user-directory setup | None |
| `caddy` | Production TLS proxy and router (`production` profile) | TCP 80/443 and UDP 443 |

The production profile runs eight long-lived containers plus the one-shot HDFS initializer. Named Docker volumes persist HDFS metadata, HDFS blocks, SecondaryNameNode checkpoints, YARN local data, the SQLite database, uploads, logs, results, and Caddy certificates. Do not use `docker compose down -v` unless you intend to delete that data.

## Environment and frontend configuration

Compose reads the repository-root `.env`; it does not read `backend/.env`. Keep VM deployment settings in the root `.env` rather than the tracked backend configuration. Copy the example to the repository root and edit it before starting:

```bash
cp .env.example .env
```

Set at least:

- `CORS_ORIGINS`: JSON list of exact browser origins (scheme and hostname, no trailing slash). The example includes the VM site and local frontend development origins.
- `API_DOMAIN`: `word-count-analytics.eastasia.cloudapp.azure.com`; needed for the production Caddy profile.
- `VITE_API_URL`: keep `/api`; it is embedded in the frontend image at build time.
- `FRONTEND_PORT` and `API_PORT`: optional host-loopback diagnostic ports (defaults `3000` and `8000`).
- Hadoop paths and service hostnames in the example are the container defaults; normally leave them unchanged.

Never put credentials in the Dockerfile or image. `.dockerignore` excludes `.env` files from image builds. Compose reads the root `.env` at runtime.

The production frontend and API share one HTTPS origin. Vite development requests to `/api` are proxied to `http://localhost:8000`; the production image uses the same `/api` base through Caddy.

## Local Docker setup

Install Docker Engine with the Compose plugin for your operating system. On Windows or macOS, Docker Desktop is suitable. From the repository root:

```bash
cp .env.example .env
docker compose config
docker compose up --build -d
docker compose ps
```

The frontend is available at `http://localhost:3000` and FastAPI diagnostics at `http://localhost:8000`. The frontend container proxies `/api` to FastAPI, so the complete application works locally without starting a separate Vite process. Hadoop services have no host-published ports.

For frontend development outside Docker, stop the frontend container to free port 3000, then run `npm install` and `npm run dev`; the Vite proxy forwards `/api` to the backend on port 8000.

## Azure Ubuntu VM deployment

1. Create an Ubuntu 22.04 VM (4 vCPUs/8 GB RAM recommended) with a static public IP. Confirm `word-count-analytics.eastasia.cloudapp.azure.com` resolves to that IP.
2. In the Azure Network Security Group allow inbound TCP 22 only from trusted administrator IPs, and TCP 80/443 for the reverse proxy. Do not add public rules for API port 8000 or any Hadoop port.
3. Install Docker Engine and the Compose plugin on the VM:

   ```bash
   sudo apt-get update
   sudo apt-get install -y ca-certificates curl git jq
   sudo install -m 0755 -d /etc/apt/keyrings
   sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
   sudo chmod a+r /etc/apt/keyrings/docker.asc
   . /etc/os-release
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${UBUNTU_CODENAME:-$VERSION_CODENAME} stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
   sudo apt-get update
   sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
   sudo systemctl enable --now docker
   sudo usermod -aG docker "$USER"
   ```

   Log out and back in after adding the user to the `docker` group. Alternatively, prefix Docker commands with `sudo`.
4. Clone or transfer the repository. For a public GitHub repository:

   ```bash
   git clone https://github.com/abhijit5996/Word-Count-Analytics-Cloud-Project.git
   cd Word-Count-Analytics-Cloud-Project
   ```

   For a private repository, use an authorized SSH/deployment key; do not put a Git token in the image or Compose file.
5. Configure the VM's root `.env` without committing it:

   ```bash
   cp .env.example .env
   nano .env
   ```

   Set `API_DOMAIN` to `word-count-analytics.eastasia.cloudapp.azure.com`, set `CORS_ORIGINS` to include `https://word-count-analytics.eastasia.cloudapp.azure.com`, and keep `VITE_API_URL=/api` and `DEBUG=false`.
6. Build and start the frontend, API, Hadoop services, and HTTPS proxy:

   ```bash
   docker compose config
   docker compose --profile production up --build -d
   docker compose ps
   ```

   The first image build downloads dependencies, React packages, and Hadoop 3.3.6. The first NameNode start formats only a new empty metadata volume; subsequent starts reuse the persisted volume.
7. Confirm DNS resolves to the VM and Caddy obtains a certificate, then open `https://word-count-analytics.eastasia.cloudapp.azure.com`.

### Ports and exposure

| Port | Access |
|---|---|
| 22/TCP | Azure NSG: restrict to trusted administrator IPs. |
| 80/TCP, 443/TCP | Azure NSG: public web traffic to Caddy; HTTPS serves both frontend and API. |
| 3000/TCP, 8000/TCP | Not public; frontend and FastAPI diagnostics are bound to VM loopback. |
| 9000, 9870, 9864, 9866, 9868, 8032, 8088, 8042 and other Hadoop ports | Docker-network only; do not publish or open in the NSG. |

## Operations and troubleshooting

Run these commands from the repository directory:

```bash
# Status and health
docker compose ps
curl -fsS http://127.0.0.1:8000/api/health
curl -fsS http://127.0.0.1:3000/
curl -fsS https://word-count-analytics.eastasia.cloudapp.azure.com/
curl -fsS https://word-count-analytics.eastasia.cloudapp.azure.com/api/health/hadoop

# HDFS and YARN readiness
docker compose exec namenode hdfs dfsadmin -report
docker compose exec resourcemanager yarn node -list -all
docker compose logs hdfs-init
docker compose exec namenode hdfs dfs -ls -d /user/abhijit /user/abhijit/wordcount/input /user/abhijit/wordcount/output
docker compose exec namenode hdfs dfs -ls -d /tmp /tmp/hadoop-yarn /tmp/hadoop-yarn/staging
docker compose exec api hdfs dfs -ls /user/abhijit/wordcount/input

# Logs
docker compose logs --tail=200 frontend api namenode datanode resourcemanager nodemanager
docker compose logs -f

# Restart/stop
docker compose restart
docker compose stop
docker compose --profile production up -d
```

If a service is unhealthy, inspect its logs and dependencies first. The NameNode formats only when its persistent metadata volume has no `current/VERSION`. Do not remove volumes to troubleshoot unless you accept losing HDFS/database data. If a VM IP or DNS record changes, update DNS; Caddy renews certificates automatically after DNS and ports 80/443 are correct.

The one-shot `hdfs-init` service creates the YARN staging path with sticky, world-writable permissions, then creates the configured HDFS user, input, and output directories as the HDFS superuser and assigns them to `HDFS_USER_NAME`. The API job user must match this value so uploads and MapReduce output can write to HDFS.

## Verify an actual Hadoop Streaming word count

Create a small test file and upload it through the existing API:

```bash
printf 'Hadoop makes word count work. Hadoop makes word count work!\n' > /tmp/wordcount-test.txt
UPLOAD=$(curl -fsS -F 'file=@/tmp/wordcount-test.txt' https://word-count-analytics.eastasia.cloudapp.azure.com/api/upload)
DATASET_ID=$(printf '%s' "$UPLOAD" | jq -r '.dataset.dataset_id')
SUBMISSION=$(curl -fsS -H 'Content-Type: application/json' \
  -d "{\"dataset_id\":\"$DATASET_ID\"}" \
  https://word-count-analytics.eastasia.cloudapp.azure.com/api/process)
JOB_ID=$(printf '%s' "$SUBMISSION" | jq -r '.job.job_id')
```

Poll until the existing job status becomes `COMPLETED`:

```bash
while true; do
  STATUS=$(curl -fsS "https://word-count-analytics.eastasia.cloudapp.azure.com/api/jobs/$JOB_ID/status")
  STATE=$(printf '%s' "$STATUS" | jq -r '.status')
  printf '%s\n' "$STATUS"
  case "$STATE" in
    COMPLETED) break ;;
    FAILED|CANCELLED) echo "MapReduce job ended with $STATE" >&2; exit 1 ;;
  esac
  sleep 3
done
```

Inspect the parsed analytics and raw Streaming output:

```bash
curl -fsS "https://word-count-analytics.eastasia.cloudapp.azure.com/api/jobs/$JOB_ID/result"
curl -fsS "https://word-count-analytics.eastasia.cloudapp.azure.com/api/jobs/$JOB_ID/download"
docker compose exec namenode hdfs dfs -cat "/user/abhijit/wordcount/output/$JOB_ID/part-*"
```

The parsed output should report `hadoop` with frequency 2 and `work` with frequency 2. This flow verifies a real upload to HDFS, Hadoop Streaming execution through YARN, and retrieval/parsing of the resulting HDFS part file; no mock result is substituted.
