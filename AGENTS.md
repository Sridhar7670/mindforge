# AGENTS.md — MindForge Coding Agent Operating Manual

> **Read this file first before making any change in this repository.**
> This document is the single entry point and operating contract for every AI coding agent working in `MindForge`. It is designed so you can work accurately without needing prior conversation history.

---

## 1. Project Snapshot

**MindForge** is a lightweight, solo-portfolio / learning project (**2–3 working-day delivery**) — a daily cognitive-training web application targeting an initial 90-day personal routine.

- **Stack:** Hybrid monorepo — `Next.js` (React, TypeScript, Tailwind CSS) + `Express` (TypeScript, primary app API) + `Python ~3.x` (`FastAPI`, `Pydantic`, exercise engine & deterministic selector) + `PostgreSQL` (mandatory from Day 1) + `Docker Compose` (mandatory from Day 1).
- **Package management:** `pnpm` workspaces for JavaScript/TypeScript apps (`apps/web`, `apps/api`) **only**. Python (`engine/`) is managed independently via `pyproject.toml` and a virtual environment (`.venv/`).
- **Database access:** **Raw SQL via `pg` (node-postgres)** with versioned plain `.sql` migration files in `apps/api/migrations/` (no ORM). See [DECISIONS.md](docs/decisions/DECISIONS.md) (ADR-010).
- **Auth & Sessions:** Passwords hashed with **Argon2id or bcrypt** (never encrypted); **signed JWT stored in `HttpOnly`, `Secure` (prod HTTPS), `SameSite=Lax` cookie** with CSRF protection (no `localStorage`, no refresh-token complexity). Registration **requires** selecting an IANA timezone (auto-detected from browser, user-editable).
- **Repository OS context:** Primary developer works on **Windows (PowerShell)**. Write shell commands and scripts with PowerShell compatibility in mind (avoid bash-only idioms like `&&` in PowerShell 5.1 examples, `export VAR=val`, or `rm -rf`).
- **Git identity / workflow:** Personal GitHub repo (`Sridhar7670/mindforge`). Work on `feat/*`, `fix/*`, or `docs/*` branches and merge into `main` via Pull Requests. **Never** run `git push --force`, `git reset --hard`, delete branches, or modify global Git config. **Never** store passwords, SSH keys, tokens, or `.env` secrets in tracked files.

---

## 2. Current Phase & Status

- **Phase:** Documentation Foundation (pre-implementation).
- **Code state:** Empty folder skeleton exists (`apps/web`, `apps/api`, `engine/*`, `infrastructure/terraform`). No application code, `package.json`, `pyproject.toml`, or `docker-compose.yml` has been scaffolded yet.
- **Check [TASKS.md](TASKS.md)** before starting any task to confirm the active milestone and dependencies.

---

## 3. Mandatory Reading Order

Follow this order before editing code or docs:

1. **`AGENTS.md`** (this file) — operating rules, boundaries, environment quirks.
2. **[docs/product/PROJECT_CONTEXT.md](docs/product/PROJECT_CONTEXT.md)** — vision, principles, explicit non-goals.
3. **[docs/product/PRODUCT_SPEC.md](docs/product/PRODUCT_SPEC.md)** — exact exercise mechanics & acceptance criteria.
4. **Task-relevant architecture docs:**
   - [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) — system topology, Docker networking, challenge lifecycle.
   - [docs/architecture/API_CONTRACTS.md](docs/architecture/API_CONTRACTS.md) — REST contracts between `web`, `api`, and `engine`.
   - [docs/architecture/DATABASE_SCHEMA.md](docs/architecture/DATABASE_SCHEMA.md) — PostgreSQL tables, indexes, constraints, migrations.
   - [docs/architecture/AGENT_DESIGN.md](docs/architecture/AGENT_DESIGN.md) — bounded agent context, tools, fallback strategy.
5. **Task-relevant engineering docs:**
   - [docs/engineering/ENGINEERING_RULES.md](docs/engineering/ENGINEERING_RULES.md) — TS/Python conventions, security, testing.
   - [docs/engineering/DEVELOPMENT_WORKFLOW.md](docs/engineering/DEVELOPMENT_WORKFLOW.md) — Windows PowerShell setup, git, migrations, tests.
   - [docs/engineering/DOCKER_GUIDE.md](docs/engineering/DOCKER_GUIDE.md) — Compose services, health checks, troubleshooting.
6. **[docs/decisions/DECISIONS.md](docs/decisions/DECISIONS.md)** — ADRs explaining *why* choices were made.
7. **[TASKS.md](TASKS.md)** & **[CHANGELOG.md](CHANGELOG.md)** — current backlog and change history.

---

## 4. Repository Map & Ownership

```text
mindforge/
├── apps/
│   ├── web/              # Next.js + React + TS + Tailwind (UI ONLY, talks only to apps/api)
│   └── api/              # Express + TS + pg (raw SQL) (PRIMARY API, owns DB, auth, streaks, history)
├── engine/               # Python ~3.x + FastAPI + Pydantic (stateless exercise & selector engine)
│   ├── exercise_selectors/ # rule_based.py (default) & ai_selector.py (optional BYOK)
│   ├── providers/        # Modular LLM provider adapters (e.g. Gemini, OpenRouter, NVIDIA)
│   ├── generators/       # sudoku.py, visual_memory.py, color_memory.py, reasoning.py (future)
│   ├── validators/       # Deterministic puzzle/game-state validators
│   ├── schemas/          # Pydantic request/response contracts
│   ├── tests/            # pytest unit & contract tests
│   ├── main.py           # FastAPI entrypoint
│   └── pyproject.toml    # Python dependencies & tooling
├── infrastructure/
│   └── terraform/        # Optional modular AWS blueprint (do NOT deploy unprompted)
├── docs/
│   ├── product/          # PROJECT_CONTEXT.md, PRODUCT_SPEC.md
│   ├── architecture/     # ARCHITECTURE.md, API_CONTRACTS.md, DATABASE_SCHEMA.md, AGENT_DESIGN.md
│   ├── engineering/      # ENGINEERING_RULES.md, DEVELOPMENT_WORKFLOW.md, DOCKER_GUIDE.md
│   └── decisions/        # DECISIONS.md
├── AGENTS.md             # You are here
├── README.md
├── CHANGELOG.md
└── TASKS.md
```

### Hard Boundary Rules

| Layer | Owns | Must NEVER Do |
| --- | --- | --- |
| `apps/web` | UI rendering, drag-and-drop, observation timers, calling `apps/api` | Call `engine` directly, access PostgreSQL, compute streaks, generate/validate Sudoku |
| `apps/api` | Auth, users, daily challenge lifecycle, PostgreSQL, SQL migrations, streaks, progression, calling `engine`, request validation | Implement Sudoku/memory generation logic in TS, expose internal `engine` routes publicly |
| `engine` | Deterministic generators & validators, rule-based exercise selector (default) + optional modular AI-assisted selector, Pydantic validation | Connect to PostgreSQL, fetch user history/streaks/profiles, persist state, use LLMs to validate Sudoku |
| Selectors (`engine/exercise_selectors`) | Selecting next exercise from backend-provided structured context (kept separate from generators) | Access DB, call external user-data APIs, modify records, invent unvalidated puzzles, return free-form prose to frontend |
| `infrastructure/terraform` | Optional AWS deployment blueprint | Create/apply cloud resources without explicit user instruction |

---

## 5. Non-Negotiable Architecture & Scope Invariants

Verify every task against these rules before writing code:

1. **PostgreSQL from Day 1.** Never use SQLite, in-memory fakes for production paths, or JSON flat-file databases.
2. **Docker Compose from Day 1.** Services communicate using Docker service names (`http://api:4000`, `http://engine:8000`, `db:5432`) inside containers — never hardcoded `localhost`.
3. **Backend owns state.** The active daily challenge MUST be persisted so refreshing the browser never generates a different challenge.
4. **Deterministic Sudoku (paper-first initially).** Generation, unique-solution guarantee, and internal validation are purely algorithmic in Python. **Never** ask an LLM to generate or certify Sudoku correctness. Initial v1 is **display-only / paper-friendly** (no answer submission, timer, mistake counter, score, or solution reveal); simple Pass/Fail submission is deferred for later.
5. **Colour reconstruction stage reset.** Correctly placed colours stay locked *within* an active stage; once the stage completes and advances, **all colours reset off the board** so the user must drag every colour again for the next stage. The base pattern stays fixed for the active daily session and changes for a new day.
6. **Streak reset option.** If a user misses a day and loses their streak, they can explicitly reset their streak/routine from the beginning (Day 1).
7. **No speculative tech.** Do **NOT** add: LangChain, LangGraph, RAG, vector databases (Qdrant/Pinecone/pgvector), embeddings, multi-agent frameworks, Redis, Kafka, background worker queues, leaderboards, social features, cognitive scoring, or analytics dashboards.
8. **Hybrid exercise selection (Classic Mode default).** Use the Python **Rule-Based Exercise Selector** by default so the app works with zero LLM keys. Optional **AI-Assisted Exercise Selection** (BYOK: Gemini, NVIDIA, etc.) may only *recommend* which exercise to pick, must use a modular provider abstraction, must never store user API keys in plaintext or expose them to frontend JS, and must automatically fall back to Classic Mode on any error/quota issue.
9. **2–3 working-day delivery discipline.** Prioritize a working, deployed end-to-end Classic Mode app over optional AI or architectural sophistication. Do not let optional AI delay Day 3 deployment.

---

## 6. Agent Execution Protocol

Follow this exact loop for every task:

1. **Read** `AGENTS.md`, relevant docs, and any existing files in the target directory.
2. **Check conventions** before adding any dependency — keep JS dependencies minimal and scoped to `apps/web` or `apps/api`; keep Python dependencies in `engine/pyproject.toml`.
3. **Stay strictly in scope.** Implement only what the user requested. Do not opportunistically refactor unrelated code or scaffold future exercises (arithmetic, reasoning, 4×4 colour grid).
4. **Prefer simple, explicit code** over abstractions — this is a 2–3 working-day learning/portfolio build.
5. **Write/update tests** appropriate to the change:
   - Python engine: `pytest` (especially Sudoku uniqueness/validity, icon/colour non-repetition, recall question accuracy, agent fallback).
   - Express API: integration/unit tests for auth, streak math, reset logic, idempotent daily challenge fetch, Zod validation.
   - Web: typecheck (`tsc --noEmit`), lint, and targeted component/logic tests where valuable.
6. **Verify** the affected code actually runs/passes tests. Never claim something works without running the check.
7. **Update docs minimally:**
   - Update `TASKS.md` when a milestone/task changes status.
   - Update `CHANGELOG.md` only for meaningful project changes (not every minor edit).
   - Update `docs/decisions/DECISIONS.md` only when a real architectural decision changes.
   - Update `docs/architecture/*` if you change an API contract, schema, or agent tool.
   - **Never** rewrite all documentation files after every prompt.

---

## 7. What Agents May and May Not Do

### May Do (within requested scope)
- Create/edit files inside `apps/web`, `apps/api`, `engine`, `docs`, and root config files.
- Add well-justified, minimal dependencies to the appropriate workspace (`pnpm` or `pyproject.toml`).
- Run local build, lint, typecheck, test, and Docker Compose commands.
- Create/run versioned `.sql` database migrations using the `apps/api` migration runner.
- Inspect git status, diffs, and logs.

### Must NOT Do (without explicit user approval)
- Implement application code during a docs-only prompt.
- Deploy to AWS or run `terraform apply`.
- Run destructive Git commands (`git push --force`, `git push --force-with-lease`, `git reset --hard`, branch deletion).
- Run destructive DB commands against non-ephemeral data (`DROP TABLE`, `TRUNCATE`, wiping production volumes).
- Introduce banned technologies (SQLite, LangChain/LangGraph, RAG, vector DBs, Redis, Kafka, multi-agent systems).
- Modify global Git config (`user.email` / `user.name`) or SSH config.
- Commit secrets, `.env` files, API keys, or credentials.
- Silently invent new product requirements — record open questions instead.

---

## 8. Common Pitfalls in This Repo (Context for Future Agents)

- **Workspace split:** Never install Python packages via `pnpm`, and never put `node_modules` inside `engine/`.
- **Icon pool seeding:** The ~100 meaningful icons for Exercise 2 (spatial memory) are stored **once** in PostgreSQL (`memory_icons` table) and passed to `engine` by the backend (or selected from the seeded catalog) — do not hardcode a second conflicting icon list inside `apps/web` and `engine`.
- **Idempotent daily challenge:** Calling `GET /api/challenges/today` twice on the same user-local calendar day must return the **same persisted challenge**, not invoke the agent/generator again.
- **Timezones & streaks:** Always define "today" carefully using the user's stored IANA timezone (default assumption documented in `docs/decisions/DECISIONS.md` and `docs/architecture/DATABASE_SCHEMA.md`).
- **PowerShell 5.1 shell:** When running commands on the developer's Windows machine, use `;` (not `&&`), PowerShell cmdlets (`Get-ChildItem`, `Select-String`), and `.venv\Scripts\Activate.ps1`.
- **CRLF vs LF:** Keep line endings consistent with existing files when editing.
- **Git SSH:** Remote `origin` uses the personal SSH alias `git@github-personal:sridhar7670/mindforge.git`. If pushing fails in a non-interactive agent shell due to missing `ssh-agent`, report it and ask the user to run `git push` interactively (never bypass or alter SSH config).

---

## 9. Required Completion Report Format

At the end of every task, report concisely:

1. **Files changed** (created/modified/deleted).
2. **Implementation summary** (what changed and why).
3. **Tests / checks executed** (exact commands).
4. **Results** (pass/fail summary, errors if any).
5. **Outstanding issues / open questions** (anything deferred or needing user input).
6. **Next recommended task** (referencing `TASKS.md`).
