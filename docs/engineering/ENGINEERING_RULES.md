# Engineering Rules — MindForge

These standards apply to all TypeScript and Python code written in MindForge.

---

## 1. TypeScript Standards (`apps/web`, `apps/api`)

- Enable `"strict": true` in `tsconfig.json`.
- Avoid `any`; use `unknown` + Zod narrowing at external boundaries.
- Validate all incoming HTTP bodies, query params, and upstream `engine` responses with **Zod**.
- Keep route handlers thin: move business logic (streaks, progression, challenge creation) into dedicated service modules.
- Use explicit return types on exported service functions.
- Prefer `async/await` with structured `try/catch` delegated to Express error middleware.
- Use `camelCase` for variables/JSON properties in JS/TS, `PascalCase` for types/components, `kebab-case` for non-component filenames.

---

## 2. Python Standards (`engine/`)

- Target **Python ~3.11+**.
- Use type hints on all public functions and generator/validator interfaces.
- Define all API and tool I/O models with **Pydantic v2** (`snake_case`).
- Keep generators and validators **pure/deterministic** (accept seed/params cleanly for unit testing).
- Manage dependencies exclusively in `engine/pyproject.toml` — never via `pnpm`.
- Format/lint with `ruff` (if adopted in `pyproject.toml`).

---

## 3. API & Error Handling Conventions

- Follow the error envelope in [API_CONTRACTS.md](../architecture/API_CONTRACTS.md):
  ```json
  { "error": { "code": "...", "message": "...", "details": {} } }
  ```
- Never leak stack traces, SQL errors, password hashes, or internal API keys in HTTP responses.
- Handle upstream `engine` failures explicitly (`503 Service Unavailable`).
- Make `GET /api/challenges/today` and `POST /api/challenges/:id/complete` **idempotent**.

---

## 4. Logging

- Use structured JSON logging (e.g., `pino` in `apps/api`, standard `logging` JSON/structured format in `engine`).
- Log: request method/path/status/duration, challenge selection mode (`agent` vs `fallback`), fallback reasons, migration runs, and errors.
- **Never log:** passwords, session tokens, JWTs, `X-Internal-API-Key`, LLM API keys, or full `Authorization` headers.

---

## 5. Environment Variables

- Maintain a documented `.env.example` at the repo root (once scaffolded).
- Validate required environment variables at startup in both `apps/api` (Zod) and `engine` (Pydantic Settings) — fail fast on missing critical vars like `DATABASE_URL`.
- **Never** commit `.env` or `.env.*` files (except `.env.example`).

---

## 6. Security Baseline

- Hash passwords with **Argon2id** (preferred) or **bcrypt** (cost ≥ 10).
- Lowercase emails before uniqueness checks and persistence.
- Always scope user-owned queries (`daily_challenges`, `user_progression`) by the authenticated `user_id`.
- Never expose Sudoku solutions or unverified spatial memory answers to the frontend before user interaction.
- Protect `engine` `/internal/*` routes with an optional shared `X-Internal-API-Key` header in addition to Docker network isolation.
- Configure explicit CORS allowlist in `apps/api` (only `WEB_ORIGIN`).
- Never use raw string interpolation in SQL; always use `pg` parameterized queries (`$1, $2, ...`).

---

## 7. Testing Expectations

- **Python (`engine/tests/`):**
  - Sudoku: valid rows/cols/boxes, difficulty clue count ranges, **strictly 1 unique solution** verified on generated puzzles.
  - Visual Memory: 9 unique icons, valid background colours, every recall question matches the generated board, avoids `recent_config_hashes`.
  - Colour Memory: 9 positions, fixed daily pattern, stage validation locks correct slots, `stage_complete` / `session_complete` logic, avoids `recent_config_hashes`.
  - Agent: fallback triggers when LLM key missing, on timeout, and on malformed output.
- **Express API (`apps/api`):**
  - Auth register/login/me/logout.
  - `GET /api/challenges/today` idempotency.
  - Streak increment, same-day idempotency, missed-day detection, and explicit reset to Day 1.
  - Zod validation error responses.
- **Web (`apps/web`):**
  - Typecheck (`tsc --noEmit`), lint, and build must pass before merging.

---

## 8. Dependency Management & Scope Discipline

- **JS/TS (`pnpm`):** Install app-specific dependencies with `pnpm --filter web add ...` or `pnpm --filter api add ...`.
- **Python:** Edit `engine/pyproject.toml` and install inside `.venv/`.
- Do **not** add banned/unnecessary dependencies: SQLite, LangChain, LangGraph, RAG libraries, vector DB clients, Redis, Kafka, or analytics SDKs.
