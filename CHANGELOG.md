# Changelog

All notable changes to **MindForge** will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this repository tracks meaningful milestones rather than individual prompts or minor formatting edits. Git history is the authoritative record of code changes.

---

## [Unreleased]

### Added
- Added CI and deployment readiness:
  - `.github/workflows/ci.yml` running Express API build/tests, Next.js typecheck, and Python `pytest`.
  - `docker-compose.prod.yml` production override (keeps `db` and `engine` private, binds `web`/`api` to localhost for reverse proxy).
  - `docs/engineering/DEPLOYMENT_GUIDE.md` covering production env vars, migrations, HTTPS cookie/CORS setup, VPS Compose, and PaaS options.
  - Updated `.gitignore` to ignore `*.tsbuildinfo` and `next-env.d.ts`.
- Implemented Profile timezone editing (`PATCH /api/profile`) and optional BYOK AI-Assisted Exercise Selection (`T-037`):
  - `apps/api/migrations/002_ai_settings.sql` and AES-256-GCM encryption helper (`apps/api/src/services/crypto.ts`) + unit tests.
  - `apps/api/src/routes/settings.ts` (`PATCH /api/profile`, `GET/PUT/DELETE /api/settings/ai` — never returns stored secrets).
  - Modular Python LLM providers (`engine/providers/` for Gemini, NVIDIA, OpenAI-compatible) and `engine/exercise_selectors/ai_selector.py` with automatic Classic Mode fallback + unit tests.
  - Next.js `/settings` page and dynamic selection-mode badge on the authenticated dashboard.
- Implemented Day 3 authenticated dashboard and exercise UIs in `apps/web`:
  - `AuthenticatedDashboard` with streak summary, lost-streak reset prompt, and persisted daily challenge loader.
  - Paper-first `SudokuExercise` (display-only 9×9 grid with print button; no timer, score, or solution reveal).
  - `VisualMemoryExercise` (3×3 observation countdown → hidden grid → recall Q&A backed by `/api/challenges/:id/verify-recall` and explicit 100-icon `lucide-react` `MemoryIcon` map).
  - `ColorMemoryExercise` (3×3 circular drag/click reconstruction, 9-colour palette, Peek button, intra-stage locking, and full board reset between stages).
  - `/history` chronological exercise log page.
- Established complete documentation foundation and AI agent operating instructions:
  - Root guides: `AGENTS.md`, `README.md`, `CHANGELOG.md`, `TASKS.md`.
  - Product docs: `docs/product/PROJECT_CONTEXT.md`, `docs/product/PRODUCT_SPEC.md`.
  - Architecture docs: `docs/architecture/ARCHITECTURE.md`, `docs/architecture/API_CONTRACTS.md`, `docs/architecture/DATABASE_SCHEMA.md`, `docs/architecture/AGENT_DESIGN.md`.
  - Engineering docs: `docs/engineering/ENGINEERING_RULES.md`, `docs/engineering/DEVELOPMENT_WORKFLOW.md`, `docs/engineering/DOCKER_GUIDE.md`.
  - Architecture Decision Records: `docs/decisions/DECISIONS.md` (ADR-001 through ADR-010, including Drizzle ORM recommendation).

### Notes
- No application code, Dockerfiles, or database migrations have been implemented yet.

---

## [0.0.1] - 2026-12-24

### Added
- Initial repository skeleton (`apps/web`, `apps/api`, `engine/*`, `infrastructure/terraform`, `docs/*`).
- MIT `LICENSE` and `.gitignore`.
- Merged GitHub initial commit with local project foundation history on `main`.
