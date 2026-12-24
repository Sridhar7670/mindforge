# Architecture Decision Records — MindForge

Concise records of significant technical and architectural decisions.

---

### ADR-001: Hybrid Next.js + Express + Python Architecture
- **Status:** Accepted
- **Context:** MindForge needs a polished React UI, a familiar TypeScript web API for auth/state/persistence, and Python for algorithmic puzzle generation, validation, and AI agent orchestration.
- **Decision:** Run three application services: `apps/web` (Next.js), `apps/api` (Express TypeScript as the **primary API**), and `engine/` (Python ~3.x FastAPI as a stateless internal engine).
- **Consequences:** Clear separation of concerns and strong fit for hackathon velocity. Adds a lightweight internal HTTP hop (`api` → `engine`).

---

### ADR-002: PostgreSQL Mandatory
- **Status:** Accepted
- **Context:** Using SQLite locally and switching to PostgreSQL later causes dialect drift, migration bugs, and hidden JSON/date issues.
- **Decision:** Use **PostgreSQL** in all environments. Never use SQLite.
- **Consequences:** Reproducible migrations, native `uuid`, `jsonb`, `date`, `timestamptz`, and production parity from the start.

---

### ADR-003: Docker & Docker Compose 
- **Status:** Accepted
- **Context:** Running PostgreSQL, Node, and Python directly on Windows creates setup friction and "works on my machine" issues.
- **Decision:** Use **Docker Compose** to orchestrate `web`, `api`, `engine`, and `db` over an internal bridge network with service-name addressing.
- **Consequences:** Developers do not need local PostgreSQL installed; consistent networking and health checks from the first commit.

---

### ADR-004: `pnpm` Workspace for JavaScript Only
- **Status:** Accepted
- **Context:** The monorepo contains both JS/TS apps and a Python service.
- **Decision:** Manage `apps/web` and `apps/api` with `pnpm` workspaces. Keep `engine/` completely outside `pnpm`.
- **Consequences:** Clean dependency boundaries with no cross-ecosystem tooling hacks.

---

### ADR-005: Python Independently Managed
- **Status:** Accepted
- **Context:** Python FastAPI has its own ecosystem (`pyproject.toml`, `.venv`, `pytest`).
- **Decision:** Manage `engine/` independently via `pyproject.toml` and a virtual environment (and its own `engine/Dockerfile`).
- **Consequences:** Idiomatic Python tooling and smaller, cleaner container builds.

---

### ADR-006: Hybrid Exercise Selection (Rule-Based Default + Optional BYOK AI)
- **Status:** Accepted
- **Context:** MindForge is a 2–3 working-day build that must work reliably without external AI costs, while still allowing users who want AI-assisted selection to bring their own key.
- **Decision:** Use a Python **Rule-Based Exercise Selector** (`engine/selectors/rule_based.py`) by default. Support an optional **AI-Assisted Exercise Selector** (`engine/selectors/ai_selector.py`) with modular provider adapters (`engine/providers/` for Gemini, NVIDIA, etc.) and automatic fallback to rule-based selection on any error/quota issue. No LangChain, LangGraph, or multi-agent frameworks.
- **Consequences:** Zero required AI cost, guaranteed uptime, clean separation between selection and deterministic generation, and no vendor lock-in.

---

### ADR-007: Backend-Owned History, Streaks, and State
- **Status:** Accepted
- **Context:** Letting an AI agent query the database directly widens the blast radius and blurs ownership.
- **Decision:** `apps/api` owns all user records, streaks, progression, history, and active daily challenge persistence. The agent receives only a minimal, backend-constructed structured context object and has **zero database access**.
- **Consequences:** Strong security boundary, guaranteed idempotent daily challenges, and simple testing.

---

### ADR-008: No RAG, Vector Database, or Embeddings
- **Status:** Accepted
- **Context:** All exercise-selection context fits in a tiny JSON object (routine day, recent exercise types, recent config hashes, difficulty params, icon pool).
- **Decision:** Do **not** introduce RAG, vector databases (Qdrant, Pinecone, pgvector), or embeddings.
- **Consequences:** Avoids unnecessary infrastructure, latency, cost, and complexity.

---

### ADR-009: Terraform as an Optional AWS Deployment Blueprint
- **Status:** Accepted
- **Context:** Local Docker development and a working 3–4 day hackathon app are the immediate priorities.
- **Decision:** Keep `infrastructure/terraform/` as an **optional, modular AWS blueprint** (VPC, ECR, ECS, ALB, RDS PostgreSQL, IAM, CloudWatch). Do not deploy or provision cloud resources during initial development.
- **Consequences:** Zero premature cloud spend; developers remain free to deploy anywhere that runs Docker + PostgreSQL.

---

### ADR-010: Raw SQL via `pg` (node-postgres) Instead of an ORM
- **Status:** Accepted
- **Context:** `apps/api` (Express + TypeScript) needs reliable PostgreSQL access and reproducible migrations for a 4–5 day build with only ~5–6 straightforward tables.
- **Decision:** Use **raw SQL via `pg` (node-postgres)** with versioned plain `.sql` migration files in `apps/api/migrations/` and a lightweight `schema_migrations` runner — **no ORM** (no Drizzle, TypeORM, or Prisma).
- **Trade-offs vs ORMs (Drizzle / Prisma / TypeORM):**

| Criteria | Raw SQL + `pg` (Accepted) | Drizzle ORM | Prisma / TypeORM |
| --- | --- | --- | --- |
| SQL transparency | Maximum — real PostgreSQL SQL | High | Abstracted DSL / decorators |
| Setup & build overhead | Zero codegen, minimal dependency | Low | Higher (binary engine / codegen) |
| Type safety | Manual TS types + Zod at boundaries | Strong inferred types | Strong after codegen |
| Migration control | Plain readable `.sql` files | Generated `.sql` files | Tool-managed migrations |
| Fit for 4–5 day build | Fast, simple, zero ORM surprises | Good | Heavier than needed |

- **Consequences:** Full SQL control and zero ORM magic. Guardrails: **always** use parameterized queries (`$1, $2`), keep queries in small repository modules under `apps/api/src/db/`, and validate inputs/outputs with Zod.

---

### ADR-011: Paper-First Sudoku in Initial Scope
- **Status:** Accepted
- **Context:** Solving a 9×9 Sudoku on screen takes a long time and creates screen fatigue. The initial goal is a quick, calm habit loop.
- **Decision:** Ship Sudoku as **display-only / paper-first** in v1 (no answer submission, timer, mistake counter, score, or solution reveal). Users copy it onto paper if desired and mark the routine complete when done (showing a lighthearted *"Our best brains are working on interactive checking!"* note if needed). Defer simple **Submit → Pass / Fail** rule verification (no per-cell hints) as a future optional enhancement.
- **Consequences:** Faster 2–3 working-day delivery and calmer UX while keeping the deterministic validator ready in Python for future use.

---

### ADR-012: Auth via Argon2id/bcrypt + Signed JWT in HttpOnly Cookie & Required Timezone
- **Status:** Accepted
- **Context:** Daily challenges and streaks depend on each user's local calendar date (DST-safe), and session handling should follow web security best practices without over-engineering.
- **Decision:** Hash passwords with **Argon2id or bcrypt** (never encrypted for decryption). Issue a **signed JWT** stored in an **`HttpOnly`, `Secure` (prod HTTPS), `SameSite=Lax`** cookie with appropriate CSRF protection (no `localStorage`, no refresh-token complexity). Require an **IANA timezone** during registration (auto-detected from browser, user-editable) and store all timestamps as PostgreSQL `TIMESTAMPTZ`.
- **Consequences:** Clean stateless session auth, no `localStorage` token exposure, and accurate local-date daily challenge and streak calculations across timezones and DST transitions.

---

### ADR-013: Bring Your Own Key (BYOK) Security for Optional AI
- **Status:** Accepted
- **Context:** Optional AI-assisted exercise selection allows users to configure their own LLM provider, model, and API key.
- **Decision:** Never store user API keys in plaintext, never log them, and never expose them to frontend JavaScript. Encrypt persisted keys server-side using an application encryption key kept outside PostgreSQL (or defer persistent BYOK to a server-side env var if needed to protect the 2–3 day deadline).
- **Consequences:** User credentials remain protected while keeping Classic Mode 100% functional without any key.
