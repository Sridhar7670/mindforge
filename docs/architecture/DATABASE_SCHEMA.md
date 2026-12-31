# Database Schema — MindForge (PostgreSQL)

**PostgreSQL is mandatory from Day 1.** SQLite is not used.

**Database Access & Migrations:** **Raw SQL via `pg` (node-postgres)** with versioned plain `.sql` migration files owned exclusively by `apps/api` (no ORM). See [DECISIONS.md](../decisions/DECISIONS.md) (ADR-010).

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--|| user_progression : tracks
    users ||--o{ daily_challenges : receives
    memory_icons ||--o{ memory_icons : "standalone catalog (~100)"
```

---

## 2. Tables & Columns

### `users`
Stores user accounts and timezone for accurate local-day streak calculation.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK`, default `gen_random_uuid()` | |
| `email` | `varchar(255)` | `UNIQUE`, `NOT NULL` | Lowercased on write |
| `password_hash` | `text` | `NOT NULL` | Argon2id or bcrypt hash |
| `display_name` | `varchar(100)` | `NOT NULL` | |
| `timezone` | `varchar(64)` | `NOT NULL` | Required IANA timezone selected at registration (e.g. `Asia/Kolkata`, `Europe/London`, `America/New_York`) |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()` | |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()` | |

### `sessions` *(optional — JWT is stored in HttpOnly cookie)*
Auth uses a **signed JWT** stored in an `HttpOnly`, `Secure` (prod HTTPS), `SameSite=Lax` cookie, so a `sessions` table is **not required for v1** (add only if you later need server-side token revocation / refresh tokens).

### `user_progression`
One row per user owning current routine state, streak state, and exercise parameters.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `uuid` | `PK`, `FK -> users.id ON DELETE CASCADE` | |
| `routine_day` | `integer` | `NOT NULL`, default `1`, `CHECK (routine_day >= 1)` | Resets to `1` on streak reset |
| `current_streak` | `integer` | `NOT NULL`, default `0`, `CHECK (current_streak >= 0)` | |
| `longest_streak` | `integer` | `NOT NULL`, default `0`, `CHECK (longest_streak >= 0)` | |
| `last_completed_date` | `date` | `NULL` | User-local calendar date |
| `routine_started_at` | `timestamptz` | `NOT NULL`, default `now()` | Updated on explicit streak reset |
| `sudoku_difficulty` | `varchar(20)` | `NOT NULL`, default `'easy'` | `'easy' | 'medium' | 'hard'` |
| `visual_memory_obs_sec` | `integer` | `NOT NULL`, default `30` | Configurable observation duration |
| `color_memory_obs_sec` | `integer` | `NOT NULL`, default `60` | Supports `60, 45, 30, 20` |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()` | |

### `memory_icons`
One-time seeded catalog of ~100 meaningful icons for Exercise 2 (Icon Spatial Memory).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `varchar(64)` | `PK` | Stable slug, e.g. `'glasses'` |
| `label` | `varchar(100)` | `NOT NULL` | Human-readable label, e.g. `'Glasses'` |
| `icon_key` | `varchar(64)` | `NOT NULL` | Icon library key / identifier |
| `category` | `varchar(50)` | `NOT NULL`, default `'general'` | Optional grouping |
| `is_active` | `boolean` | `NOT NULL`, default `true` | Allows disabling an icon cleanly |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()` | |

### `daily_challenges`
Persists one challenge per user per calendar day (serves as both active challenge and exercise history).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK`, default `gen_random_uuid()` | |
| `user_id` | `uuid` | `FK -> users.id ON DELETE CASCADE`, `NOT NULL` | |
| `challenge_date` | `date` | `NOT NULL` | User-local calendar date |
| `routine_day` | `integer` | `NOT NULL` | Routine day when assigned |
| `exercise_type` | `varchar(32)` | `NOT NULL` | `'sudoku' | 'visual_memory' | 'color_memory'` |
| `config_hash` | `varchar(128)` | `NOT NULL` | SHA-256 hash to prevent recent repetition |
| `status` | `varchar(20)` | `NOT NULL`, default `'pending'` | `'pending' | 'completed'` |
| `selection_mode` | `varchar(20)` | `NOT NULL`, default `'deterministic'` | `'deterministic' | 'agent' | 'fallback' | 'user_choice'` |
| `selection_reason` | `text` | `NULL` | Brief reason from selector |
| `observation_duration_sec` | `integer` | `NULL` | Snapshot used for this challenge |
| `payload` | `jsonb` | `NOT NULL` | Exercise data (no Sudoku solution stored/exposed) |
| `session_state` | `jsonb` | `NOT NULL`, default `'{}'` | E.g. spatial recall answers, colour `current_stage` |
| `completed_at` | `timestamptz` | `NULL` | Set once on completion |
| `created_at` | `timestamptz` | `NOT NULL`, default `now()` | |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()` | |

### Constraints & Indexes on `daily_challenges`
- **Unique constraint:** `UNIQUE (user_id, challenge_date)` — guarantees at most one daily challenge per user per day even under concurrent refreshes.
- **Check constraints:**
  - `exercise_type IN ('sudoku', 'visual_memory', 'color_memory')`
  - `status IN ('pending', 'completed')`
  - `selection_mode IN ('deterministic', 'agent', 'fallback', 'user_choice')`
- **Indexes:**
  - `idx_daily_challenges_user_date_desc` on `(user_id, challenge_date DESC)` — fast history & recent-exercises lookup.
  - `idx_daily_challenges_user_hash` on `(user_id, exercise_type, config_hash)` — fast recent-configuration deduplication.

### `user_ai_settings`
Stores optional per-user BYOK AI selector settings (`002_ai_settings.sql`, `003_add_openrouter_provider.sql`). Never stores plaintext API keys.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `uuid` | `PK`, `FK -> users.id ON DELETE CASCADE` | |
| `enabled` | `boolean` | `NOT NULL`, default `false` | |
| `provider` | `varchar(32)` | `NOT NULL`, `CHECK (provider IN ('gemini', 'openrouter', 'nvidia', 'openai_compatible'))` | |
| `model` | `varchar(120)` | `NOT NULL`, default `'gemini-2.0-flash'` | |
| `base_url` | `text` | `NULL` | Used for OpenAI-compatible endpoints |
| `api_key_encrypted` | `text` | `NULL` | AES-256-GCM ciphertext (`iv:tag:data`) |
| `updated_at` | `timestamptz` | `NOT NULL`, default `now()` | |

### `streak_resets` *(optional lightweight audit table)*
If desired, tracks explicit streak resets without destroying past `daily_challenges` rows.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PK`, default `gen_random_uuid()` | |
| `user_id` | `uuid` | `FK -> users.id ON DELETE CASCADE`, `NOT NULL` | Indexed |
| `previous_streak` | `integer` | `NOT NULL` | |
| `previous_routine_day` | `integer` | `NOT NULL` | |
| `reset_at` | `timestamptz` | `NOT NULL`, default `now()` | |

---

## 3. Recent Configuration Deduplication

Instead of maintaining a separate redundant table, `apps/api` queries the last **N** (e.g., 14) `config_hash` values from `daily_challenges` for that `user_id` (optionally scoped by `exercise_type`) and passes them in `recent_config_hashes` to `engine`.

---

## 4. Migration & Seeding Strategy

1. **Plain SQL migrations:** Versioned `.sql` files in `apps/api/migrations/` (e.g., `001_init.sql`, `002_add_streak_resets.sql`).
2. **Tracking table:** A lightweight `schema_migrations (filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())` table records executed migrations.
3. **Commit SQL migrations** to Git so every environment reproduces the exact schema.
4. **Apply migrations:** `pnpm --filter api db:migrate` runs unapplied `.sql` files in filename order inside a transaction.
5. **Parameterized queries:** All runtime queries use `pg` parameterized placeholders (`$1, $2, ...`) — never string interpolation — with Zod validating API boundaries.
6. **Seed `memory_icons`:** Idempotent SQL/TS seed script (`ON CONFLICT (id) DO NOTHING`) populates the ~100 meaningful icons once (`lucide-react` default; FontAwesome also compatible).
