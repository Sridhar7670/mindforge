# Development Workflow — MindForge

Written with **Windows PowerShell** as the primary developer shell (PowerShell 5.1+ compatible).

> Note: In PowerShell 5.1, use `;` to chain commands instead of bash `&&`.

---

## 1. Prerequisites

- **Docker Desktop** (with Compose v2) — mandatory for PostgreSQL and full-stack runs.
- **Node.js LTS** (20+) & **pnpm** (`corepack enable` or `npm install -g pnpm`).
- **Python ~3.11+** (optional locally if running `engine` tests outside Docker).
- **Git** configured with personal repository identity.

---

## 2. Repository & Environment Setup

```powershell
# Clone (if not already present)
git clone git@github-personal:sridhar7670/mindforge.git
cd mindforge

# Create local environment file (once .env.example is scaffolded)
Copy-Item .env.example .env
```

---

## 3. Running with Docker Compose (Recommended)

```powershell
# Build and start all services (db, engine, api, web)
docker compose up --build

# Detached mode
docker compose up -d --build

# View logs for a single service
docker compose logs -f api
docker compose logs -f engine

# Stop services (preserves PostgreSQL volume)
docker compose down
```

---

## 4. `pnpm` Workspace Workflow (JavaScript / TypeScript Only)

*(Applies once `pnpm-workspace.yaml` and app `package.json` files exist.)*

```powershell
# Install all JS dependencies
pnpm install

# Add a dependency to a specific workspace
pnpm --filter api add zod
pnpm --filter web add lucide-react

# Run typecheck, lint, tests across JS workspaces
pnpm typecheck
pnpm lint
pnpm test
```

Never install Python packages via `pnpm`.

---

## 5. Python Engine Environment (`engine/`)

*(Optional for running tests/linting directly on the host outside Docker.)*

```powershell
cd engine
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -e ".[dev]"

# Run tests
pytest

# Return to repo root
cd ..
```

Or run tests directly inside Docker:

```powershell
docker compose exec engine pytest
```

---

## 6. Database Migrations (Raw SQL + `pg`)

```powershell
# Apply pending .sql migration files in apps/api/migrations/
pnpm --filter api db:migrate

# (Inside Docker if API container is running)
docker compose exec api pnpm db:migrate

# Seed ~100 meaningful icons idempotently
docker compose exec api pnpm db:seed
```

Add new schema changes as numbered `.sql` files in `apps/api/migrations/` (e.g. `002_feature.sql`) and commit them to Git. The migration runner tracks applied filenames in `schema_migrations`.

---

## 7. Git Branching & Pull Request Workflow

MindForge uses a simple solo-friendly PR workflow:

- `main` — stable branch.
- `feat/*` — new features (e.g., `feat/sudoku-engine`).
- `fix/*` — bug fixes (e.g., `fix/streak-timezone`).
- `docs/*` — documentation updates (e.g., `docs/project-documentation`).

### Standard Flow

```powershell
git checkout main
git pull
git checkout -b feat/your-feature-name

# ... make focused changes & run tests ...

git status
git add <files>
git commit -m "feat: short imperative summary"
git push -u origin feat/your-feature-name
```

Then open a **Pull Request** on GitHub into `main`.

### Commit Conventions (Conventional Commits)
- `feat:` new functionality
- `fix:` bug fix
- `docs:` documentation only
- `test:` adding/updating tests
- `chore:` tooling, Docker, config, maintenance
- `refactor:` internal restructuring without behaviour change

### Safety Rules
- Do **not** force-push (`--force` or `--force-with-lease`) to `main`.
- Do **not** run `git reset --hard` or delete branches casually.
- Do **not** modify the global Git identity (this repo uses repository-local personal identity).
- Do **not** commit `.env`, secrets, passwords, or SSH keys.
