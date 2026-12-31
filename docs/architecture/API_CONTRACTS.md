# API Contracts — MindForge

MindForge exposes two distinct HTTP surfaces:
1. **Public App API (`apps/api`, Express TS)** — consumed by `apps/web`. Prefix: `/api`.
2. **Internal Engine API (`engine`, FastAPI Python)** — consumed **only** by `apps/api`. Prefix: `/internal`.

All payloads use `application/json` with `camelCase` on the Express API and `snake_case` (standard Python/Pydantic) on the FastAPI engine. `apps/api` maps cleanly between the two.

---

## 1. Error Envelope (Both Services)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": {}
  }
}
```

Standard HTTP codes: `400` validation, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `503` upstream engine unavailable, `500` internal error.

---

## 2. Public App API (`apps/api` — Express TS)

### Health
- **`GET /api/health`** *(public)* — Owner: `apps/api`.
  - Returns `{ "status": "ok", "database": "connected", "engine": "connected" }`.

### Authentication & User Profile
- Password hashing: **Argon2id or bcrypt** (never encrypted for decryption).
- Session token: **signed JWT** stored in an **`HttpOnly`, `Secure` (prod HTTPS), `SameSite=Lax`** cookie.

- **`POST /api/auth/register`** — Owner: `apps/api`
  - Body: `{ "email": string, "password": string, "displayName": string, "timezone": string }` *(required IANA timezone, e.g. `"Asia/Kolkata"`, pre-detected from browser and editable by user)*
  - `201`: `{ "user": UserProfile }` (sets `HttpOnly` JWT cookie)
- **`POST /api/auth/login`** — Owner: `apps/api`
  - Body: `{ "email": string, "password": string }`
  - `200`: `{ "user": UserProfile }`
- **`POST /api/auth/logout`** — Owner: `apps/api`
  - `200`: `{ "success": true }`
- **`GET /api/auth/me`** *(auth required)* — Owner: `apps/api`
  - `200`: `{ "user": UserProfile }`
- **`PATCH /api/profile`** *(auth required)* — Owner: `apps/api`
  - Body: `{ "displayName"?: string, "timezone"?: string }`
  - `200`: `{ "user": UserProfile }`

`UserProfile`:
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "displayName": "Sridhar",
  "timezone": "Asia/Kolkata",
  "createdAt": "2026-12-24T00:00:00.000Z"
}
```

### Daily Challenge
- **`GET /api/challenges/today`** *(auth required)* — Owner: `apps/api` (calls `engine` only if none persisted for today).
  - Idempotent: always returns the same persisted challenge for the user's local calendar date.
  - `200`:
```json
{
  "challenge": {
    "id": "uuid",
    "challengeDate": "2026-12-24",
    "routineDay": 1,
    "exerciseType": "sudoku | visual_memory | color_memory",
    "status": "pending | completed",
    "observationDurationSec": 30,
    "payload": { "...exercise-specific public payload..." },
    "sessionState": { "...current stage / answered questions..." },
    "selectionMode": "deterministic",
    "completedAt": null
  },
  "streak": {
    "currentStreak": 4,
    "longestStreak": 7,
    "lastCompletedDate": "2026-12-23",
    "isStreakLost": false,
    "routineDay": 5
  },
  "weeklyChoices": {
    "limit": 3,
    "used": 0,
    "remaining": 3,
    "weekStart": "2026-12-28"
  }
}
```
  - **Important:** For `sudoku`, `payload` contains `{ "grid": number[][], "difficulty": "easy" | "medium" | "hard", "clueCount": number }`. **Never** includes the solution.
  - For `visual_memory`, `payload` contains `{ "grid": Cell[], "questions": PublicRecallQuestion[] }` (correct answers stripped until checked).
  - For `color_memory`, `payload` contains `{ "palette": ColorOption[], "pattern": string[], "totalStages": 9 }` (UI only reveals target positions for the active stage during observation/peek).

- **`GET /api/challenges/:id`** *(auth required)* — Owner: `apps/api`
  - Returns a single persisted challenge belonging to the authenticated user.

- **`POST /api/challenges/today/choose`** *(auth required)* — Owner: `apps/api`
  - Body: `{ "exerciseType": "sudoku" | "visual_memory" | "color_memory" }`
  - Switches today's `pending` challenge to the user's chosen exercise (limited to **3 days per ISO week**, resetting Monday in user's local timezone; returns `403 WEEKLY_CHOICE_LIMIT` once exhausted, `409` if already completed).
  - `200`: `{ "challenge": DailyChallenge, "streak": StreakSummary, "weeklyChoices": WeeklyChoices }`

### Exercise Interaction Validation (Game State Only)
- **`POST /api/challenges/:id/verify-recall`** *(auth required, `visual_memory` only)* — Owner: `apps/api` (delegates validation to `engine`).
  - Body: `{ "questionId": string, "answer": string }`
  - `200`: `{ "questionId": string, "correct": boolean, "correctAnswer": string, "allAnswered": boolean }`

- **`POST /api/challenges/:id/verify-color-stage`** *(auth required, `color_memory` only)* — Owner: `apps/api` (delegates validation to `engine`).
  - Body: `{ "stage": number, "placements": { "positionIndex": number, "colorHex": string }[] }`
  - `200`:
```json
{
  "stage": 2,
  "lockedPositions": [0],
  "stageComplete": false,
  "nextStage": 2,
  "boardResetRequired": false,
  "sessionComplete": false
}
```
  - When `stageComplete === true` and `stage < 9`: `nextStage = stage + 1` and **`boardResetRequired = true`** (frontend clears all placed colours for the next stage).

### Completion, Streaks & History
- **`POST /api/challenges/:id/complete`** *(auth required)* — Owner: `apps/api`
  - Idempotent. Marks challenge completed, updates `user_progression`, calculates streak.
  - `200`: `{ "challenge": DailyChallenge, "streak": StreakSummary }`

- **`GET /api/streak`** *(auth required)* — Owner: `apps/api`
  - `200`: `{ "currentStreak": number, "longestStreak": number, "lastCompletedDate": string | null, "isStreakLost": boolean, "routineDay": number }`

- **`POST /api/streak/reset`** *(auth required)* — Owner: `apps/api`
  - Explicitly resets the user's routine back to Day 1 and `currentStreak` to `0` after a lost streak. Preserves past history rows.
  - `200`: `{ "streak": StreakSummary }`

- **`GET /api/history`** *(auth required)* — Owner: `apps/api`
  - Query: `?limit=30&offset=0`
  - `200`: `{ "items": HistoryItem[], "total": number }`
  - `HistoryItem`: `{ "id": "uuid", "challengeDate": "2026-12-23", "routineDay": 4, "exerciseType": "sudoku", "status": "completed", "completedAt": "..." }`

### Optional BYOK AI Settings
- **`GET /api/settings/ai`** *(auth required)* — Owner: `apps/api`
  - Returns `{ "enabled": boolean, "provider": "gemini" | "openrouter" | "nvidia" | "openai_compatible", "model": string, "baseUrl": string | null, "hasApiKey": boolean, "encryptionConfigured": boolean }` (never returns stored API keys).
- **`PUT /api/settings/ai`** *(auth required)* — Owner: `apps/api`
  - Body: `{ "enabled": boolean, "provider": ..., "model": string, "baseUrl"?: string | null, "apiKey"?: string, "clearApiKey"?: boolean }`
  - Encrypts `apiKey` server-side with AES-256-GCM (`AI_ENCRYPTION_KEY`); returns `503 ENCRYPTION_NOT_CONFIGURED` if saving a key without `AI_ENCRYPTION_KEY`.
- **`DELETE /api/settings/ai`** *(auth required)* — Owner: `apps/api`
  - Removes user AI settings and stored encrypted key.

---

## 3. Internal Engine API (`engine` — FastAPI Python)

Called **exclusively** by `apps/api` via `http://engine:8000`. Optional header: `X-Internal-API-Key`.

- **`GET /health`** — Owner: `engine`
  - Returns `{ "status": "ok" }`.

- **`POST /internal/select-and-generate`** — Owner: `engine` (selector + deterministic generators; supports optional `ai_config` for BYOK recommendation and optional `force_exercise` for user custom choices)
  - Request:
```json
{
  "routine_day": 5,
  "current_streak": 4,
  "last_exercise": "sudoku",
  "available_exercises": ["sudoku", "visual_memory", "color_memory"],
  "recent_exercises": ["sudoku", "visual_memory"],
  "recent_config_hashes": ["sha256:..."],
  "difficulty_params": {
    "sudoku_difficulty": "easy",
    "visual_memory_observation_sec": 30,
    "color_memory_observation_sec": 60
  },
  "icon_pool": [
    { "id": "glasses", "label": "Glasses", "icon_key": "glasses" }
  ]
}
```
  - Response:
```json
{
  "exercise_type": "color_memory",
  "selection_mode": "deterministic",
  "selection_reason": "Rotated to avoid repeating recent sudoku and visual_memory sessions.",
  "config_hash": "sha256:...",
  "observation_duration_sec": 60,
  "payload": { "...validated exercise payload..." }
}
```

- **`POST /internal/validate/visual-memory`** — Owner: `engine`
  - Validates a user's recall answer against the stored board + question definition.

- **`POST /internal/validate/color-memory`** — Owner: `engine`
  - Validates stage placements against the fixed session pattern, returning `locked_positions`, `stage_complete`, and `session_complete`.

---

## 4. Ownership Summary

| Capability | Owning Service |
| --- | --- |
| Auth & user management | `apps/api` |
| Daily challenge persistence & idempotency | `apps/api` |
| Streak calculation, lost-streak detection & reset | `apps/api` |
| Exercise history & progression | `apps/api` |
| Bounded AI exercise selection & fallback | `engine` |
| Sudoku generation & unique-solution validation | `engine` |
| Spatial memory board & question generation | `engine` |
| Colour pattern generation & stage validation | `engine` |
| UI rendering, timers, drag-and-drop | `apps/web` |
