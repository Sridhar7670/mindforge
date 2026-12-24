# Product Specification — MindForge

This document defines the exact functional behaviour and acceptance criteria for the initial MindForge product.

---

## 1. Exercise 1: Sudoku (9×9)

### Behaviour
- Generates a valid 9×9 Sudoku puzzle deterministically in the Python engine.
- Guarantees **exactly one unique solution**.
- Validates generated puzzles internally before returning them to the backend.
- Supports configurable difficulty levels (e.g., `easy`, `medium`, `hard`) via puzzle-generation parameters such as target clue count.
- Returns structured JSON puzzle data (`grid` with `null`/`0` for blanks, `difficulty`, `clueCount`).

### Explicit Constraints (Initial Product — Paper-First)
- **Must be 100% algorithmic.** Never use an LLM to generate or certify Sudoku correctness.
- **Display-only / paper-first:** The user is encouraged to copy the puzzle onto paper and solve off-screen so they are not staring at a screen for a long session.
- **No user answer submission** to the backend in v1.
- **No solving-time tracking.**
- **No mistake tracking.**
- **No score calculation.**
- **No solution display / reveal button.**
- When the user finishes on their end, they close/complete the daily routine from the dashboard (optional friendly note where answer submission would live: *"Our best brains are working on interactive checking!"*).

### Future Enhancement (Deferred — Not in Initial Build)
- Optional **Submit → Pass / Fail** check: once the user fills all cells and clicks Submit, validate the board strictly against Sudoku rules (rows, columns, 3×3 boxes, and original clues) and return **only** `passed` or `failed` — **no** per-cell hints (never say "cell X is right / cell Y is wrong").

### Acceptance Criteria
- [ ] Generated 9×9 grid has valid initial clues (no duplicate 1–9 in any row, column, or 3×3 box).
- [ ] Internal solver confirms **strictly 1** valid solution exists for every generated puzzle.
- [ ] The backend never sends the solution to the frontend in the initial product.
- [ ] Difficulty parameter noticeably changes puzzle density/clue count.
- [ ] Refreshing the page loads the **same persisted puzzle** for that day.
- [ ] No timer, mistake counter, score, or solution button is shown in the UI.

---

## 2. Exercise 2: Icon / Emoji Spatial Memory (3×3)

### Behaviour
- Displays a 3×3 grid (9 cells, indexed row `0..2`, col `0..2` or labeled top-left through bottom-right).
- Each cell is populated with:
  - A unique meaningful icon/emoji selected from a seeded pool of **~100 icons** stored once in PostgreSQL (`memory_icons` table).
  - A background colour chosen from a curated palette of distinct colours.
- **Observation phase:** User observes the full 3×3 arrangement for a configurable duration (e.g., 30 seconds default).
- **Hidden phase:** Grid hides all icons and background colours.
- **Recall phase:** System presents positional and visual recall questions generated deterministically from the **actual generated board**.
  - Example questions:
    - *"Which icon was in the top-right cell?"*
    - *"What colour was behind the centre icon?"*
    - *"Which icon was below the glasses icon?"*
- Answer choices are rendered cleanly (icon choices or colour swatches depending on question type).
- Validates answers as part of the game interaction (correct/incorrect feedback only).
- Avoids recently repeated board configurations using a canonical configuration hash checked against recent history passed by the backend.

### Explicit Constraints
- Do **not** build performance analytics, reaction-time metrics, or cognitive scores.
- Do **not** hardcode conflicting icon lists in multiple services; PostgreSQL is the single source of truth for the ~100-icon pool.

### Acceptance Criteria
- [ ] Pool of ~100 meaningful icons is seeded once in PostgreSQL.
- [ ] Every generated board contains 9 distinct icons placed across a 3×3 grid with background colours.
- [ ] Every recall question is mathematically derivable from the actual board and has a single unambiguous correct answer.
- [ ] Observation timer hides the grid reliably when time expires (or when user clicks "Ready").
- [ ] Configuration hash avoids repeating recently used layouts.
- [ ] No cognitive scores or analytics are recorded/displayed.

---

## 3. Exercise 3: Colour Reconstruction Memory (3×3)

### Behaviour
- **Layout:**
  - A 3×3 grid containing **9 circular positions**.
  - A palette of **at least 9 distinct colours** displayed below the grid.
- **Session Pattern:**
  - A complete 9-position colour arrangement is generated once for the daily session and **remains fixed throughout the active session**.
  - A **different arrangement** is generated for a new daily session (avoiding recently repeated configurations via hash comparison).
- **Phases per stage:**
  1. **Observation phase:** Show the current stage's target coloured positions (stage `k` reveals `k` target positions from the fixed daily pattern) for a configurable observation duration.
  2. **Hidden phase:** Hide the target colours.
  3. **Reconstruction phase:** User drags colours from the palette into the circular positions.
- **Progression within a session:**
  - Starts at **Stage 1** (1 coloured position to remember).
  - Progressively unlocks Stage 2, 3, … up to **Stage 9** (all 9 coloured positions).
  - **Within an active stage:** A correctly placed colour **remains locked** in its position so the user gets immediate game-state feedback.
  - **Between stages (CRITICAL RULE):** Once the current stage is correctly completed and unlocks the next stage, **all colours on the board reset** so the user must drag **all colours again** from scratch for the new stage.
- **Peek button:**
  - User can click **Peek** during reconstruction to briefly view the original target pattern for the current stage again and then continue reconstructing.
- **Observation duration:**
  - Configurable duration (default e.g. 60 seconds).
  - Supports progressive reduction across higher progression levels (e.g., `60s → 45s → 30s → 20s`).
- **Grid size:**
  - Keep **3×3** for the initial product.
  - **4×4** is noted as a future optional difficulty mode after substantial progression — not an automatic day-based requirement.

### Explicit Constraints
- Correctness validation is **game-state validation only** (determines whether the user can advance), **not** cognitive performance evaluation.
- No image recognition or freehand drawing evaluation.

### Acceptance Criteria
- [ ] Displays 9 circular slots in a 3×3 grid and a palette of 9+ distinct colours.
- [ ] Starts at 1 coloured position and advances up to 9 coloured positions.
- [ ] Same base pattern remains fixed for the active daily session across refreshes.
- [ ] New daily session generates a non-repeating base pattern.
- [ ] Correctly placed colours stay in place during the active stage.
- [ ] Completing a stage **resets all colours on the board** before starting the next stage.
- [ ] **Peek** button lets the user view the original pattern again and continue without losing progress.
- [ ] Observation duration is configurable (and ready for `60 → 45 → 30 → 20` second stepping).
- [ ] No cognitive scores or analytics are displayed.

---

## 4. Optional Future Exercises (Out of Scope)

The architecture keeps `engine/generators/` extensible for:
- Arithmetic challenges.
- Logical reasoning.
- Pattern recognition.
- Additional memory exercises.

Do **not** implement these during the initial scope unless explicitly requested.

---

## 5. Daily Routine, Completion, Streaks & Progression

### Daily Exercise Selection
- Each user receives **one daily challenge** per calendar day (in their configured timezone).
- Backend persists the active daily challenge in PostgreSQL so refreshing the page always returns the same challenge.
- Exercise selection is handled by the Python engine's bounded single agent using structured context supplied by the backend (with deterministic fallback).

### Completion
- User marks the daily challenge complete once finished (for Spatial Memory / Colour Memory, after completing the required interaction; for Sudoku, manual "Mark Complete").
- Completing the challenge records `completed_at`, updates the streak, increments `routine_day`, and appends to exercise history.
- Completing the same challenge twice is idempotent (does not double-count streak).

### Streak Calculation & Reset
- **Active streak:** Completing a challenge on day `N` when day `N-1` was completed increments `current_streak` by 1.
- **Same-day completion:** Does not double-increment.
- **Missed day (lost streak):** If the gap between the last completed date and today is > 1 calendar day, the streak is marked as broken/lost (`is_streak_lost = true` in API response, `current_streak` is `0`).
- **Explicit Reset:** When a streak is lost, the user can choose **Reset from Beginning**, which resets `current_streak` to `0`, `routine_day` back to `1`, and restarts the 90-day routine cleanly (historical completion records remain preserved for history viewing).

### Progression State
- Tracks:
  - `routine_day` (1..90+, restarts at 1 on explicit reset).
  - `sudoku_difficulty` (`easy` → `medium` → `hard`).
  - `visual_memory_observation_sec` (configurable).
  - `color_memory_observation_sec` (configurable, e.g. `60 → 45 → 30 → 20`).
  - `recent_config_hashes` (used to avoid repeating recent icon/colour layouts).

### Exercise History
- Simple chronological list of past daily challenges: date, exercise type, status (`completed` / `pending` / `skipped`), routine day.
- No charts, rankings, or cognitive scores.

### Acceptance Criteria
- [ ] `GET /api/challenges/today` returns the exact same persisted challenge across page refreshes.
- [ ] Completing today's challenge updates streak once and records `completed_at`.
- [ ] Missing one or more calendar days accurately flags a lost streak.
- [ ] User can explicitly reset from Day 1 when a streak is lost without crashing or deleting past history rows.
- [ ] Exercise history displays past challenges accurately without analytics bloat.
