# MindForge Tasks & Implementation Roadmap

Track project milestones, priorities, and dependencies here. Update status as tasks move from **Pending** → **In Progress** → **Completed**.

**Target delivery window:** **2–3 working days** (complete lifecycle: design → build → integrate → Docker → GitHub → deploy). *(The **90 days** refers to the length of the user's daily cognitive-training routine inside the app, not development time.)*

---

## Completed

- [x] **T-001 (P0):** Initialize repository structure, `.gitignore`, MIT `LICENSE`, and Git branch tracking (`main`, `docs/project-foundation`).
- [x] **T-002 (P0):** Create complete documentation foundation and `AGENTS.md` operating manual.

---

## In Progress

*(None — ready to begin Day 1 foundation.)*

---

## Day 1 — Foundation & Authentication

| ID | Priority | Task | Depends On | Notes |
| --- | --- | --- | --- | --- |
| T-010 | P0 | Add `pnpm-workspace.yaml`, root `package.json`, and `.env.example` | T-002 | JS/TS only (`apps/web`, `apps/api`) |
| T-011 | P0 | Scaffold `apps/api` (Express + TypeScript + Zod + Pino + `/api/health`) | T-010 | Strict TS config, structured error middleware |
| T-012 | P0 | Scaffold `apps/web` (Next.js App Router + TypeScript + Tailwind CSS) | T-010 | Basic layout and API connectivity check |
| T-013 | P0 | Scaffold `engine/` (`pyproject.toml`, FastAPI, Pydantic, `/health`) | T-002 | Independent Python env (not managed by pnpm) |
| T-014 | P0 | Create Dockerfiles (`apps/web`, `apps/api`, `engine`) and `docker-compose.yml` | T-011–T-013 | PostgreSQL service, volume, health checks, service-name networking |
| T-015 | P0 | Configure `pg` pool, plain `.sql` migration runner (`schema_migrations`), and initial migration | T-011, T-014 | Raw SQL, `TIMESTAMPTZ` everywhere, no ORM |
| T-016 | P1 | Seed ~100 meaningful icons (`memory_icons` table, idempotent) | T-015 | Default to `lucide-react` (FontAwesome also fine) |
| T-017 | P0 | Implement registration (with required IANA timezone), login, logout, `/api/auth/me` | T-015 | Argon2id/bcrypt hash + signed JWT in `HttpOnly`, `Secure` (prod), `SameSite=Lax` cookie |

---

## Day 2 — Exercises & Python Integration

| ID | Priority | Task | Depends On | Notes |
| --- | --- | --- | --- | --- |
| T-020 | P0 | Implement deterministic Sudoku generator & unique-solution validator (`engine/generators/sudoku.py`) | T-013 | Basic difficulty params; `pytest` suite |
| T-021 | P0 | Implement Icon Spatial Memory generator & recall validator (`engine/generators/visual_memory.py`) | T-013 | 3×3 grid, 9 cells, colour + icon recall Q&A, avoid recent hashes |
| T-022 | P0 | Implement Colour Reconstruction generator & validator (`engine/generators/color_memory.py`) | T-013 | 3×3 circular grid, fixed base pattern, stages 1→9, board reset between stages |
| T-023 | P0 | Implement Python **Rule-Based Exercise Selector** (`engine/selectors/rule_based.py`) | T-020–T-022 | Default Classic Mode; separate from generators |
| T-024 | P0 | Expose internal FastAPI routes (`/internal/select-and-generate`, `/internal/generate/*`, `/internal/validate/*`) | T-023 | Optional `X-Internal-API-Key` header |
| T-025 | P0 | Implement `GET /api/challenges/today` (idempotent per user-local calendar date) | T-017, T-024 | DST-safe local date calculation, persists challenge |
| T-026 | P0 | Implement interaction validation, `POST /api/challenges/:id/complete`, streak calculation, history & `POST /api/streak/reset` | T-025 | Backend-owned; delegates recall/colour checks to `engine` |

---

## Day 3 — Frontend, Testing & Deployment

| ID | Priority | Task | Depends On | Notes |
| --- | --- | --- | --- | --- |
| T-030 | P0 | Build auth pages (Register with browser-detected timezone picker / Login) and protected shell | T-012, T-017 | User confirms or changes IANA timezone |
| T-031 | P0 | Build Dashboard (today's challenge, current streak, lost-streak reset prompt, history link) | T-025, T-026 | Displays persisted challenge |
| T-032 | P0 | Build Sudoku 9×9 UI (paper-first display) | T-025 | Display-only; no submit, timer, score, or solution reveal |
| T-033 | P0 | Build Icon Spatial Memory 3×3 UI | T-026 | Observation countdown → hidden grid → recall Q&A |
| T-034 | P0 | Build Colour Reconstruction 3×3 UI | T-026 | Drag-and-drop palette, Peek, stage lock, full board reset after each stage |
| T-035 | P0 | Test auth, timezone/DST boundaries, streak logic, and clean `docker compose up --build` | T-030–T-034 | `pytest` + API tests + `tsc`/build |
| T-036 | P0 | Push final changes to GitHub & deploy working app | T-035 | Any Docker + managed PostgreSQL host |
| T-037 | P2 | *(Optional, only if Classic Mode is working)* Add **AI-Assisted Exercise Selector** (`engine/selectors/ai_selector.py` + `engine/providers/`) with encrypted BYOK settings & automatic fallback | T-036 | Do not delay Day 3 deployment |

---

## Explicitly Excluded from v1 (Future Enhancements)

- LLM-based exercise-selection agent & agent frameworks
- RAG, vector databases, embeddings
- Sudoku Pass/Fail submit check (no per-cell hints)
- Advanced Sudoku difficulty rating beyond basic clue-count configs
- Analytics, cognitive scores, performance dashboards, leaderboards
- Notifications / email reminders / admin dashboards
- Terraform AWS deployment automation (`infrastructure/terraform/` remains optional future blueprint)
- Additional exercises (`reasoning.py`, arithmetic, pattern recognition, 4×4 colour grid)

---

## Resolved Decisions

- **Delivery window:** 2–3 working days (app supports a 90-day user routine).
- **Database access:** Raw SQL via `pg` (node-postgres) with plain `.sql` migrations (no ORM).
- **Exercise selection:** Hybrid — Python **Rule-Based Exercise Selector** by default (zero AI cost); optional user-configured **AI-Assisted Exercise Selector** (BYOK: Gemini, NVIDIA, etc.) with automatic fallback.
- **Auth & Sessions:** Argon2id/bcrypt password hash + signed JWT in `HttpOnly`, `Secure` (prod), `SameSite=Lax` cookie + CSRF protection (no `localStorage`, no refresh tokens).
- **Timezone:** Required IANA timezone selection during registration (auto-detected from browser, user-editable); all DB timestamps stored as `TIMESTAMPTZ`.
- **Icon library:** `lucide-react` by default (FontAwesome also acceptable).
- **Sudoku initial UX:** Display-only / paper-first (no submission, timer, score, or solution reveal). Future Pass/Fail-only submission check deferred.

## Open Decisions

*(None blocking Day 1 implementation.)*
