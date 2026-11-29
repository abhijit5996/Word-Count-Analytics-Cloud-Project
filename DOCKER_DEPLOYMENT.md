# Docker Deployment

## Architecture

The existing React/Vite dashboard remains hosted separately (for example, on Vercel). Its API client calls the existing FastAPI routes; the backend continues to upload files, submit Hadoop Streaming jobs to YARN, read the results from HDFS, and store job/analytics data in SQLite.

```text
Vercel React app
    └── HTTPS: VITE_API_URL=https://<API_DOMAIN>/api
          └── Caddy (production profile; TLS termination)
                └── FastAPI API container
                      ├── Hadoop CLI / Hadoop Streaming 3.3.6
                      ├── NameNode ── DataNode (persistent HDFS volumes)
                      ├── SecondaryNameNode (persistent checkpoint volume)
                      └── ResourceManager ── NodeManager (YARN)
```

Hadoop daemons run in separate containers on a private Docker bridge network. Hadoop ports are not published on the VM. The API is published only on the VM loopback interface for local diagnostics; production traffic reaches it through Caddy on ports 80/443. Caddy and its production profile are required for an HTTPS API endpoint usable by an HTTPS Vercel site.

This is a single-node Hadoop cluster, not a highly available or multi-worker deployment. HDFS replication is set to one. Use an Azure VM with at least 4 vCPUs and 8 GB RAM for this configuration.

## Files and services

| File/service | Purpose |
|---|---|
| [`Dockerfile`](./Dockerfile) | Multi-target image: Ubuntu 22.04, OpenJDK 11, Hadoop 3.3.6, and the FastAPI runtime. |
| [`docker-compose.yml`](./docker-compose.yml) | API, NameNode, DataNode, SecondaryNameNode, ResourceManager, NodeManager, health checks, and volumes. |
| [`docker/hadoop/conf/`](./docker/hadoop/conf/) | Hadoop core, HDFS, YARN, MapReduce, and Java configuration. |
| [`docker/hadoop/entrypoint.sh`](./docker/hadoop/entrypoint.sh) | Formats an empty NameNode volume once and starts one foreground Hadoop daemon per container. |
| [`docker/mapreduce/`](./docker/mapreduce/) | Project-local Python mapper and reducer shipped with each Streaming job. |
| [`docker/Caddyfile`](./docker/Caddyfile) | Production HTTPS reverse proxy to FastAPI. |
| [`.dockerignore`](./.dockerignore) | Excludes credentials, VCS data, local dependencies, caches, and generated data from the build context. |
| [`.env.example`](./.env.example) | Safe Compose/application configuration template; contains no credentials. |

Compose services:

| Service | Role | Published ports |
|---|---|---|
| `api` | FastAPI, Hadoop client/Streaming JAR, SQLite, uploads and result parsing | `127.0.0.1:${API_PORT:-8000}` only |
| `namenode` | HDFS metadata and RPC | None |
| `datanode` | HDFS block storage | None |
| `secondarynamenode` | HDFS checkpoints | None |
| `resourcemanager` | YARN scheduler | None |
| `nodemanager` | YARN worker and MapReduce containers | None |
| `caddy` | Optional production TLS reverse proxy (`production` profile) | TCP 80/443 and UDP 443 |

Named Docker volumes persist HDFS metadata, HDFS blocks, SecondaryNameNode checkpoints, YARN local data, the SQLite database, uploads, logs, results, and Caddy certificates. Do not use `docker compose down -v` unless you intend to delete that data.

## Environment and frontend configuration

Compose reads the repository-root `.env`; it does not read `backend/.env`. Keep VM deployment settings in the root `.env` rather than the tracked backend configuration. Copy the example to the repository root and edit it before starting:

```bash
cp .env.example .env
```

Set at least:

- `CORS_ORIGINS`: JSON list of exact browser origins (scheme and hostname, no trailing slash), e.g. `["https://your-project.vercel.app"]`.
- `API_DOMAIN`: `word-count-analytics.eastasia.cloudapp.azure.com`; needed for the production Caddy profile.
- `API_PORT`: optional host-loopback port for local API diagnostics (default `8000`).
- Hadoop paths and service hostnames in the example are the container defaults; normally leave them unchanged.

Never put credentials in the Dockerfile or image. `.dockerignore` excludes `.env` files from image builds. Compose reads the root `.env` at runtime.

In Vercel, add the build environment variable:

```text
VITE_API_URL=https://word-count-analytics.eastasia.cloudapp.azure.com/api
```

Set this value in Vercel and redeploy the frontend. Development retains the existing `http://localhost:8000/api` fallback; production builds fail clearly if `VITE_API_URL` is missing. The response formats and `/api` endpoints are unchanged.

## Local Docker setup

Install Docker Engine with the Compose plugin for your operating system. On Windows or macOS, Docker Desktop is suitable. From the repository root:

```bash
cp .env.example .env
# Edit CORS_ORIGINS for the local Vite origin, e.g. http://localhost:5173
docker compose config
docker compose up --build -d
docker compose ps
```

The backend is available at `http://localhost:8000`; its existing health endpoint is `http://localhost:8000/api/health`. Start the existing frontend separately with `npm install` and `npm run dev`. The Hadoop services have no host-published ports.

To access a local API from another device, do not expose the API port directly; configure a TLS reverse proxy and restrict inbound network access.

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

   Set `API_DOMAIN` to the DNS name pointing at the VM and `CORS_ORIGINS` to the deployed Vercel origin. Keep `DEBUG=false`.
6. Build and start Hadoop, the API, and the HTTPS proxy:

   ```bash
   docker compose config
   docker compose --profile production up --build -d
   docker compose ps
   ```

   The first image build downloads Hadoop 3.3.6. The first NameNode start formats only a new empty metadata volume; subsequent starts reuse the persisted volume.
7. Set Vercel's `VITE_API_URL` to `https://<API_DOMAIN>/api` and redeploy. Confirm DNS resolves to the VM and the Caddy certificate is issued.

### Ports and exposure

| Port | Access |
|---|---|
| 22/TCP | Azure NSG: restrict to trusted administrator IPs. |
| 80/TCP, 443/TCP | Azure NSG: public web traffic to Caddy; HTTPS is the frontend API endpoint. |
| 8000/TCP | Not public; FastAPI is bound to `127.0.0.1` on the VM and is also reachable internally by Caddy. |
| 9000, 9870, 9864, 9866, 9868, 8032, 8088, 8042 and other Hadoop ports | Docker-network only; do not publish or open in the NSG. |

## Operations and troubleshooting

Run these commands from the repository directory:

```bash
# Status and health
docker compose ps
curl -fsS http://127.0.0.1:8000/api/health
curl -fsS https://word-count-analytics.eastasia.cloudapp.azure.com/api/health/hadoop

# HDFS and YARN readiness
docker compose exec namenode hdfs dfsadmin -report
docker compose exec resourcemanager yarn node -list -all
docker compose exec api hdfs dfs -ls /user/abhijit/wordcount/input

# Logs
docker compose logs --tail=200 api namenode datanode resourcemanager nodemanager
docker compose logs -f

# Restart/stop
docker compose restart
docker compose stop
docker compose --profile production up -d
```

If a service is unhealthy, inspect its logs and dependencies first. The NameNode formats only when its persistent metadata volume has no `current/VERSION`. Do not remove volumes to troubleshoot unless you accept losing HDFS/database data. If a VM IP or DNS record changes, update DNS; Caddy renews certificates automatically after DNS and ports 80/443 are correct.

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
