# MindForge

**MindForge** is a lightweight daily cognitive-training web application designed to help users build a consistent mental exercise habit through short, focused daily challenges.

The initial goal is a **90-day personal cognitive-training routine** built around three core exercises: **Sudoku**, **Icon/Emoji Spatial Memory**, and **Colour Reconstruction Memory**.

> **Current status:** Documentation foundation phase. Application code, Docker configuration, and migrations will be implemented next according to [TASKS.md](TASKS.md).

---

## Core Features

- **Sudoku (9×9):** Deterministically generated valid puzzles with exactly one unique solution and configurable difficulty. *(No timer, mistake counter, score, or solution reveal in initial scope.)*
- **Icon / Emoji Spatial Memory (3×3):** Observe 9 icons and background colours for a configurable duration, then answer positional and visual recall questions generated from the actual board. Uses a pool of ~100 meaningful icons seeded once in PostgreSQL.
- **Colour Reconstruction Memory (3×3):** Drag colours from a 9+ colour palette to reconstruct a hidden pattern. Progresses from 1 up to 9 coloured positions with a **Peek** button. Correctly placed colours lock within a stage; after completing each stage, the board resets so all colours are placed again for the next stage.
- **Daily Routine & Streaks:** One persisted daily challenge per day, completion tracking, streak calculation, exercise history, and an option to reset the routine from Day 1 if a streak is lost.
- **Classic Mode (Default — No AI Required):** A **Rule-Based Exercise Selector** in Python chooses the next suitable exercise using deterministic conditional logic. MindForge works 100% out of the box with zero external AI keys or costs.
- **AI-Assisted Mode (Optional — BYOK):** Users can optionally enable AI-assisted exercise selection by configuring their own provider, model, and API key (e.g., Google Gemini, NVIDIA, or other supported providers). If a key is missing, invalid, or out of quota, MindForge automatically falls back to Classic Mode. *(All puzzle generation and validation remain strictly deterministic in Python.)*

---

## Technology Stack

| Layer | Technology | Role |
| --- | --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS | Web UI, exercise interfaces, streak & history views |
| Backend API | Node.js, Express.js, TypeScript, `pg` (raw SQL) | Primary API, auth, PostgreSQL persistence, streaks, progression |
| Exercise & Decision Engine | Python ~3.x, FastAPI, Pydantic | Deterministic generators/validators, rule-based selector, optional BYOK LLM |
| Database | PostgreSQL | Mandatory from Day 1 (no SQLite) |
| Local Dev | Docker & Docker Compose | Mandatory from Day 1; service-to-service networking |
| JS Monorepo | `pnpm` workspaces | Manages `apps/web` and `apps/api` only |
| Infra Blueprint | Terraform (optional) | Modular AWS deployment reference (not deployed) |

---

## Repository Structure

```text
mindforge/
├── apps/
│   ├── web/              # Next.js frontend
│   └── api/              # Express TypeScript primary API
├── engine/               # Independently managed Python FastAPI engine
│   ├── agent/            # Bounded single agent + deterministic fallback
│   ├── generators/       # sudoku.py, visual_memory.py, color_memory.py, reasoning.py
│   ├── validators/       # Deterministic validators
│   ├── schemas/          # Pydantic request/response schemas
│   ├── tests/            # pytest suite
│   ├── main.py           # FastAPI entrypoint
│   └── pyproject.toml    # Python dependencies (not managed by pnpm)
├── infrastructure/
│   └── terraform/        # Optional AWS Terraform modules
├── docs/
│   ├── product/          # Vision & functional specifications
│   ├── architecture/     # Architecture, APIs, DB schema, agent design
│   ├── engineering/      # Rules, workflow, Docker guide
│   └── decisions/        # Architecture Decision Records (ADRs)
├── AGENTS.md             # Operating contract for AI coding agents
├── CHANGELOG.md          # Meaningful project change log
├── TASKS.md              # Prioritized backlog and milestones
└── README.md
```

---

## Documentation Index

- **Start here (AI agents):** [AGENTS.md](AGENTS.md)
- **Product:** [PROJECT_CONTEXT.md](docs/product/PROJECT_CONTEXT.md) · [PRODUCT_SPEC.md](docs/product/PRODUCT_SPEC.md)
- **Architecture:** [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) · [API_CONTRACTS.md](docs/architecture/API_CONTRACTS.md) · [DATABASE_SCHEMA.md](docs/architecture/DATABASE_SCHEMA.md) · [AGENT_DESIGN.md](docs/architecture/AGENT_DESIGN.md)
- **Engineering:** [ENGINEERING_RULES.md](docs/engineering/ENGINEERING_RULES.md) · [DEVELOPMENT_WORKFLOW.md](docs/engineering/DEVELOPMENT_WORKFLOW.md) · [DOCKER_GUIDE.md](docs/engineering/DOCKER_GUIDE.md)
- **Decisions:** [DECISIONS.md](docs/decisions/DECISIONS.md)

---

## Planned Local Development (Docker First)

> These commands apply once the scaffolding milestone in [TASKS.md](TASKS.md) is complete. No local PostgreSQL installation is required.

### Prerequisites

- Docker Desktop (with Docker Compose v2)
- Node.js LTS & `pnpm` (for local typechecks/linting outside containers)
- Python ~3.11+ (optional locally; runs inside Docker by default)
- Git

### Environment Setup (Windows PowerShell)

```powershell
Copy-Item .env.example .env
# Edit .env with local PostgreSQL credentials, JWT secret, and optional LLM API key
```

### Start All Services

```powershell
docker compose up --build
```

Expected local endpoints:
- **Web (Next.js):** `http://localhost:3000`
- **API (Express):** `http://localhost:4000`
- **Engine (FastAPI, internal):** `http://localhost:8000` *(dev port exposed for local inspection; containers call `http://engine:8000`)*
- **PostgreSQL:** `localhost:5432` *(containers connect to `db:5432`)*

### Planned Testing Commands

```powershell
# JavaScript / TypeScript (pnpm workspace)
pnpm test
pnpm typecheck
pnpm lint

# Python engine (inside venv or container)
docker compose exec engine pytest
```

See [DEVELOPMENT_WORKFLOW.md](docs/engineering/DEVELOPMENT_WORKFLOW.md) and [DOCKER_GUIDE.md](docs/engineering/DOCKER_GUIDE.md) for full instructions.

---

## Future Deployment

`infrastructure/terraform/` is reserved for an **optional, modular AWS blueprint** (VPC, ECR, ECS, ALB, RDS PostgreSQL, IAM, CloudWatch). Nothing is deployed during initial development; you may deploy MindForge to any container host that supports Docker and managed PostgreSQL.

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
