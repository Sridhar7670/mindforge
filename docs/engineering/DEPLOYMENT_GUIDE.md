# Deployment Guide — MindForge

MindForge runs as four containers (`web`, `api`, `engine`, `db`) and can be deployed to any platform that supports Docker and PostgreSQL (a single VPS with Docker Compose + Caddy/Nginx, Railway, Render, Fly.io, or AWS ECS/RDS).

> **Keep `web` and `api` under the same site over HTTPS** (e.g., `mindforge.example.com` and `api.mindforge.example.com`, or routed via `/api/*` on the same domain) so `HttpOnly`, `Secure`, `SameSite=Lax` JWT cookies work cleanly without cross-site cookie issues.

---

## 1. Required Production Environment Variables

| Variable | Required | Service | Notes |
| --- | --- | --- | --- |
| `POSTGRES_USER` | Yes (Compose DB) | `db` | Database username |
| `POSTGRES_PASSWORD` | Yes (Compose DB) | `db` | Strong random password |
| `POSTGRES_DB` | Yes (Compose DB) | `db` | Database name |
| `DATABASE_URL` | Yes | `api` | `postgresql://<user>:<pw>@<host>:5432/<db>` (use `db` inside Compose) |
| `NODE_ENV` | Yes | `api` | Must be `production` (enables `Secure` cookie & rejects dev `JWT_SECRET`) |
| `JWT_SECRET` | Yes | `api` | Random 32+ char secret (`openssl rand -hex 32`) |
| `WEB_ORIGIN` | Yes | `api` | Exact public HTTPS origin of `web` (for CORS + CSRF origin check) |
| `ENGINE_URL` | Yes | `api` | Private URL of `engine` (e.g., `http://engine:8000`) |
| `INTERNAL_API_KEY` | Yes | `api`, `engine` | Shared random secret for `X-Internal-API-Key` |
| `NEXT_PUBLIC_API_URL` | Yes (build-time!) | `web` | Public HTTPS base URL of `api` (baked in during `next build`) |
| `INTERNAL_API_URL` | Optional | `web` | Private SSR URL of `api` (e.g., `http://api:4000`) |
| `AI_ENCRYPTION_KEY` | Optional | `api` | Required **only** if users save BYOK LLM API keys in `/settings` |

> **Security note:** `api` refuses to boot in `production` if `JWT_SECRET` still equals the development default.

---

## 2. Database Provisioning & Migrations

- PostgreSQL 16+ is required.
- `apps/api` automatically applies versioned `.sql` migrations (`apps/api/migrations/`) on startup inside transactions tracked by `schema_migrations`, and idempotently seeds the 100 `memory_icons`.
- Back up your PostgreSQL volume or enable managed automated backups before exposing publicly.

---

## 3. Option A — Single VPS with Docker Compose

1. Clone the repo and create `.env` from `.env.example` with strong production secrets.
2. Start services using the production override (keeps `db` and `engine` private, binds `web` and `api` to `127.0.0.1` for a reverse proxy):
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```
3. Configure Caddy or Nginx for HTTPS:
   - `https://mindforge.example.com` → `http://127.0.0.1:3000`
   - `https://mindforge.example.com/api/*` (or `https://api.mindforge.example.com`) → `http://127.0.0.1:4000`
4. Verify:
   - `GET https://<api-host>/api/health` returns `{"status":"ok","database":"connected","engine":"connected"}`.
   - Register, refresh `/` (daily challenge stays identical), complete, check `/history`, and verify `/settings`.

---

## 4. Option B — Managed PaaS (Railway / Render / Fly.io)

1. Provision a managed PostgreSQL database.
2. Deploy `engine` from `./engine/Dockerfile` as a **private service** (no public domain).
3. Deploy `api` from `./apps/api/Dockerfile` with `DATABASE_URL`, `ENGINE_URL` (private URL), `JWT_SECRET`, `INTERNAL_API_KEY`, `WEB_ORIGIN`, `NODE_ENV=production`, and optional `AI_ENCRYPTION_KEY`.
4. Deploy `web` from `./apps/web/Dockerfile` passing `NEXT_PUBLIC_API_URL` as a **Docker build arg** as well as a runtime env var.

---

## 5. Rollback & Troubleshooting

- **Cookies not sent in browser:** Confirm `WEB_ORIGIN` matches the exact browser origin (no trailing slash), `NODE_ENV=production` is served over HTTPS, and `web` + `api` share the same site.
- **Engine unreachable (`503`):** Confirm `INTERNAL_API_KEY` matches on both `api` and `engine`, and `ENGINE_URL` uses the private service address.
- **BYOK key save returns `503`:** Set `AI_ENCRYPTION_KEY` on `api` (or leave Classic Mode active — no key needed).
