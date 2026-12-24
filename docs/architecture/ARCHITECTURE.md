# System Architecture — MindForge

## 1. High-Level Architecture

MindForge uses a **hybrid four-service architecture** orchestrated via **Docker Compose** from Day 1:

1. **`web` (`apps/web`)** — Next.js + React + TypeScript + Tailwind CSS frontend.
2. **`api` (`apps/api`)** — Express.js + TypeScript primary application API (uses raw SQL via `pg`).
3. **`engine` (`engine/`)** — Python ~3.x + FastAPI + Pydantic stateless exercise & bounded agent service.
4. **`db` (PostgreSQL)** — Relational database (persistent Docker volume locally; managed RDS optionally in production).

```mermaid
flowchart LR
    User["Browser / User"] -->|HTTP :3000| Web["apps/web (Next.js)"]
    Web -->|REST JSON :4000 /api/*| API["apps/api (Express TS)"]
    API -->|pg / raw SQL :5432| DB[("PostgreSQL (db)")]
    API -->|Internal HTTP :8000 /internal/*| Engine["engine (FastAPI Python)"]
    Engine -->|Optional Tool-Calling LLM| LLM["External LLM API (optional)"]
```

> **Networking rule:** Inside Docker containers, services communicate strictly via **Docker service names** (`http://api:4000`, `http://engine:8000`, `db:5432`). Hardcoded `localhost` is only for browser-to-host access during local development.

---

## 2. Component Responsibilities

### `apps/web` (Next.js Frontend)
- Authentication pages (register, login, logout).
- Dashboard showing today's persisted challenge, current streak, lost-streak reset prompt, and history link.
- Interactive UIs for:
  - Sudoku (9×9 display/scratchpad — no submission, timer, mistake counter, score, or solution).
  - Icon Spatial Memory (3×3 observation countdown → hidden grid → recall Q&A).
  - Colour Reconstruction Memory (3×3 circular drag-and-drop grid, 9+ colour palette, Peek button, stage lock, full board reset between stages).
- Daily completion state and exercise history view.
- Talks **only** to `apps/api`. Never contacts `engine` or `db`.

### `apps/api` (Express TypeScript — Primary API)
- Authentication, password hashing, session/JWT verification, and authorization.
- User profile management (including timezone).
- **Owns all state:** PostgreSQL persistence, plain `.sql` migrations, active daily challenge lifecycle, completion tracking, streak calculation, lost-streak reset, progression state, and recent configuration hashes.
- Constructs structured context JSON and calls `engine` over internal HTTP.
- Validates incoming requests and engine responses with Zod.
- Centralised structured error handling and logging.

### `engine` (Python FastAPI — Stateless Engine)
- Purely stateless compute service (no database driver, no PostgreSQL connection string).
- Deterministic exercise generators:
  - `sudoku.py` — algorithmic 9×9 generator with unique-solution verification.
  - `visual_memory.py` — 3×3 icon + colour board and deterministic recall question generator.
  - `color_memory.py` — 3×3 colour pattern generator avoiding recent hashes.
- Deterministic validators (`validators/`): Sudoku validity/uniqueness, spatial recall answer check, colour stage placement check.
- Single bounded AI agent (`agent/`): selects the next suitable exercise from backend-provided context and invokes generator tools. Falls back deterministically if LLM is unavailable.
- Strict Pydantic request/response schemas (`schemas/`).

### `db` (PostgreSQL)
- Single source of truth for users, auth records, ~100 seeded icons (`memory_icons`), daily challenges, challenge session state, completion records, progression state, and streak history.

---

## 3. Daily Challenge Lifecycle

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web (Next.js)
    participant A as API (Express TS)
    participant D as PostgreSQL
    participant E as Engine (FastAPI)

    U->>W: Open Dashboard
    W->>A: GET /api/challenges/today
    A->>D: Check daily_challenges for (user_id, local_today)

    alt Already exists for today
        D-->>A: Return persisted challenge
    else No challenge yet for today
        A->>D: Fetch progression, recent exercises, recent config hashes, icon pool (100)
        A->>E: POST /internal/select-and-generate {context}
        E->>E: Bounded agent selects exercise (or deterministic fallback)
        E->>E: Deterministic generator builds & validates challenge
        E-->>A: Structured challenge payload + config_hash + selection_meta
        A->>D: Persist daily_challenge & update recent_config_hashes
    end

    A-->>W: Daily challenge JSON (never includes Sudoku solution)
    W-->>U: Render exercise UI
```

---

## 4. Exercise Interaction & Completion Flow

### Sudoku
- `apps/api` omits the Sudoku solution before persisting/returning to `apps/web`.
- User interacts locally and clicks **Mark Complete** → `POST /api/challenges/:id/complete`.

### Icon Spatial Memory
- Observation timer runs client-side.
- On recall answer submission → `POST /api/challenges/:id/verify-recall` → `apps/api` forwards board + question + user answer to `engine` `/internal/validate/visual-memory` → returns `{ correct: boolean, correctAnswer }` (game-state validation only).
- After answering all recall questions, user completes the challenge → `POST /api/challenges/:id/complete`.

### Colour Reconstruction Memory
- Daily session has **one fixed 9-position pattern** persisted in `daily_challenges.payload`.
- On stage check / placement validation → `POST /api/challenges/:id/verify-color-stage` → `apps/api` forwards target pattern, current stage (`1..9`), and placed colours to `engine` `/internal/validate/color-memory` → returns which positions are locked/correct and whether stage is complete.
- Backend updates `session_state.current_stage`:
  - If stage `k` completes (`k < 9`), backend increments `current_stage` to `k + 1` and resets placed colours to empty so the UI resets the entire board for stage `k + 1`.
  - If stage `9` completes, challenge is ready to be marked complete.

---

## 5. Failure Handling

| Failure Scenario | Handling Strategy |
| --- | --- |
| LLM API timeout / error / missing API key | `engine/agent` falls back immediately to deterministic round-robin/recency-aware exercise selection and marks `selection_mode: "fallback"`. |
| LLM returns invalid exercise type or malformed output | Pydantic validation catches it; `engine/agent` discards output and runs deterministic fallback. |
| `engine` unreachable from `api` | `api` returns `503 Service Unavailable` with clean structured error; does **not** persist a broken challenge. |
| `db` unavailable on startup | Docker Compose health checks delay `api` startup until PostgreSQL reports healthy. |
| Duplicate `GET /api/challenges/today` race | Unique constraint `(user_id, challenge_date)` in PostgreSQL ensures only one challenge is persisted per day; losing request re-reads the committed row. |
| Duplicate `POST /api/challenges/:id/complete` | Idempotent check on `status === 'completed'` returns existing completion without double-incrementing streak. |

---

## 6. Security & Deployment Boundaries

- **Only `web` and `api` are intended for public ingress.** `engine` and `db` stay on the private Docker network (dev compose may bind `engine:8000` / `db:5432` to host for local debugging only).
- `api` ↔ `engine` calls include an optional shared header (`X-Internal-API-Key`) configured via environment variable.
- Production deployment is **not** coupled to any single cloud. `infrastructure/terraform/` holds an optional modular AWS blueprint (VPC, ECR, ECS, ALB, RDS PostgreSQL, IAM, CloudWatch).
