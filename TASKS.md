# MindForge Tasks & Implementation Roadmap

Track project milestones, priorities, and dependencies here. Update status as tasks move from **Pending** → **In Progress** → **Completed**.

**Target delivery window:** **2–3 working days** (complete lifecycle: design → build → integrate → Docker → GitHub → deploy). *(The **90 days** refers to the length of the user's daily cognitive-training routine inside the app, not development time.)*

---

## Completed

- [x] **T-001 (P0):** Initialize repository structure, `.gitignore`, MIT `LICENSE`, and Git branch tracking (`main`, `docs/project-foundation`).
- [x] **T-002 (P0):** Create complete documentation foundation and `AGENTS.md` operating manual.
- [x] **T-010 – T-017 (P0/P1):** Workspace, Docker Compose, PostgreSQL migrations, 100-icon seed, registration (IANA timezone), login, and `HttpOnly` JWT cookie auth.
- [x] **T-020 – T-026 (P0):** Deterministic Sudoku, Icon Spatial Memory, Colour Reconstruction, Rule-Based Exercise Selector, FastAPI internal routes, idempotent daily challenge & streak APIs.
- [x] **T-030 – T-034 (P0):** Next.js auth pages, authenticated sanctuary dashboard, paper-first Sudoku UI, Icon Spatial Memory UI, Colour Reconstruction UI (with Peek, stage lock & board reset between stages), and Exercise History page.
- [x] **T-035 (P0):** Live E2E API/Docker smoke test verified (register → `PATCH /api/profile` timezone → `GET /api/settings/ai` → idempotent `GET /api/challenges/today` → complete → history → streak reset), plus 20/20 API unit tests and 8 Python engine tests.
- [x] **T-037 (P2):** Profile timezone editor (`PATCH /api/profile`) and optional BYOK **AI-Assisted Exercise Selector** (`engine/providers/` for Gemini, NVIDIA, OpenAI-compatible; `engine/exercise_selectors/ai_selector.py` with automatic Classic Mode fallback; `002_ai_settings.sql` + AES-256-GCM encryption; `/api/settings/ai`; Next.js `/settings` page).

---

## Remaining — Merge & Deploy

| ID | Priority | Task | Depends On | Notes |
| --- | --- | --- | --- | --- |
| T-036 | P0 | Push & merge `feature/day3-exercises-ui` and `feature/profile-and-byok-ai` → `develop` → `main`, then deploy | T-035 | Any Docker + managed PostgreSQL host |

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
