# Docker Guide — MindForge

**Docker & Docker Compose are mandatory from Day 1.** Developers must not need to install PostgreSQL directly on their machines.

---

## 1. Planned Container Architecture

Four services run on a single Compose bridge network (`mindforge_net`):

| Service | Context / Image | Internal Address | Dev Host Port | Persistent Volume |
| --- | --- | --- | --- | --- |
| `db` | `postgres:16-alpine` | `db:5432` | `5432` | `mindforge_pgdata:/var/lib/postgresql/data` |
| `engine` | `./engine/Dockerfile` | `http://engine:8000` | `8000` (dev inspection) | None (stateless) |
| `api` | `./apps/api/Dockerfile` | `http://api:4000` | `4000` | None |
| `web` | `./apps/web/Dockerfile` | `http://web:3000` | `3000` | None |

> **Golden rule:** Inside containers, services **always** call each other by Docker service name (`db`, `engine`, `api`), never `localhost` or `127.0.0.1`.

---

## 2. Dockerfile Strategy

- **`apps/api/Dockerfile`:** Multi-stage Node LTS image (`deps` → `build` → `runner` or dev target with watch mode). Runs as non-root user in production stage.
- **`apps/web/Dockerfile`:** Multi-stage Node LTS image using Next.js standalone output for production; dev target supports hot reload.
- **`engine/Dockerfile`:** Slim Python ~3.11 image (`python:3.11-slim`). Installs dependencies from `pyproject.toml`, runs `uvicorn main:app --host 0.0.0.0 --port 8000`.
- Add `.dockerignore` in each build context (and root) to exclude `node_modules`, `.venv`, `.git`, `.next`, `.env`, and `__pycache__`.

---

## 3. Health Checks & Startup Dependencies

- **`db`:** `pg_isready -U $POSTGRES_USER -d $POSTGRES_DB` (interval 5s, retries 10).
- **`engine`:** `GET http://localhost:8000/health` returns `200`.
- **`api`:**
  - `depends_on: db: { condition: service_healthy }, engine: { condition: service_healthy }`.
  - Healthcheck: `GET http://localhost:4000/api/health`.
- **`web`:**
  - `depends_on: api: { condition: service_healthy }`.

---

## 4. Planned Environment Variables (`.env.example`)

| Variable | Example (Local Dev) | Used By | Notes |
| --- | --- | --- | --- |
| `POSTGRES_USER` | `mindforge` | `db`, `api` | Local DB user |
| `POSTGRES_PASSWORD` | `change_me_local` | `db`, `api` | Never commit real secrets |
| `POSTGRES_DB` | `mindforge` | `db`, `api` | Database name |
| `DATABASE_URL` | `postgresql://mindforge:change_me_local@db:5432/mindforge` | `api` | Uses service name `db` |
| `API_PORT` | `4000` | `api` | Express port |
| `ENGINE_URL` | `http://engine:8000` | `api` | Uses service name `engine` |
| `INTERNAL_API_KEY` | `dev-internal-key` | `api`, `engine` | Shared header `X-Internal-API-Key` |
| `SESSION_SECRET` | `change_me_min_32_chars` | `api` | Session/JWT signing secret |
| `WEB_ORIGIN` | `http://localhost:3000` | `api` | CORS allowlist |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | `web` (browser) | Browser-side API base URL |
| `INTERNAL_API_URL` | `http://api:4000` | `web` (SSR) | Server-side container-to-container URL |
| `LLM_API_KEY` | *(optional)* | `engine` | Leave empty to test deterministic fallback |
| `LLM_MODEL` | *(optional)* | `engine` | Provider/model identifier |

---

## 5. Development vs Production Considerations

| Concern | Local Development | Production |
| --- | --- | --- |
| Exposed ports | `3000`, `4000`, `8000`, `5432` | Only ingress to `web` / `api` via ALB / reverse proxy |
| DB storage | Named Docker volume `mindforge_pgdata` | Managed PostgreSQL (e.g. RDS) |
| Migrations | Manual or entrypoint `db:migrate` | Explicit one-off migration task before rollout |
| Secrets | Local `.env` (gitignored) | Secret manager / platform env vars |
| Hot reload | Bind mounts optional (watch carefully on Windows) | Disabled; immutable multi-stage images |

---

## 6. Common Troubleshooting (Windows / PowerShell)

- **Port already in use (`5432`, `3000`, `4000`, `8000`):** Check with `Get-NetTCPConnection -LocalPort 5432` or stop conflicting local services.
- **`api` cannot connect to `db`:** Confirm `DATABASE_URL` uses `@db:5432` (not `@localhost:5432`).
- **`api` cannot connect to `engine`:** Confirm `ENGINE_URL` uses `http://engine:8000` (not `http://localhost:8000`).
- **Stale DB state (reset local dev DB only):** `docker compose down -v` **deletes** the local PostgreSQL volume — only do this when intentionally wiping dev data.
- **Line-ending issues in shell scripts:** Ensure any `.sh` container entrypoint scripts use **LF** line endings (not CRLF).
