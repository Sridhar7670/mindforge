# Project Context — MindForge

## 1. Product Vision

**MindForge** is a lightweight, personal daily cognitive-training application designed to help users build a consistent mental exercise habit through short, focused daily sessions.

Its purpose is simple: **open MindForge, complete one daily exercise, mark the routine complete, and maintain your streak.**

The initial target is a **90-day personal cognitive-training routine** focusing on memory practice, logical thinking, and visual reasoning — without the clutter of competitive gaming or heavy analytics.

---

## 2. Target Users

- **Primary user (initial scope):** Solo developer / individual learner wanting a calm, distraction-free daily mental exercise routine.
- **Secondary users (future-compatible):** Anyone who prefers habit consistency over scores, rankings, or medicalised brain-training claims.

---

## 3. Problem Being Solved

Most brain-training apps overwhelm users with:
- Aggressive gamification, ads, and leaderboards.
- Arbitrary "brain scores" that imply clinical or competitive evaluation.
- Repetitive static puzzles with no daily habit loop or progression.

MindForge solves this by offering **one freshly selected, non-repeating daily exercise** backed by deterministic puzzle integrity, gentle progression, and simple streak tracking.

---

## 4. Product Principles

1. **Consistency over intensity:** Short daily sessions beat marathon workouts.
2. **Simple and calm:** Minimal UI, clear exercise flow, zero unnecessary dashboards.
3. **Trustworthy exercises:** Puzzles and recall validation are deterministic — never hallucinated by an LLM.
4. **Habit, not evaluation:** Track *whether* you showed up and your current stage/streak, never *how smart* you are.
5. **Freshness without repetition:** Avoid recently repeated icon/colour configurations.
6. **Practical engineering:** Built for a 3–4 day hackathon implementation window with clean boundaries and Day-1 Docker + PostgreSQL reliability.

---

## 5. Explicit Non-Goals

MindForge is **NOT**:
- A competitive gaming platform (no leaderboards, rankings, or multiplayer).
- A cognitive assessment, diagnostic, or medical application.
- A performance-scoring application (no IQ estimates, percentiles, or cognitive scores).
- An analytics-heavy productivity platform (no complex charts, heatmaps, or time-per-move dashboards).
- A social platform (no profiles, friends, sharing feeds, or comments).
- An LLM showcase relying on RAG, vector databases, embeddings, or multi-agent swarms.

---

## 6. Initial 90-Day Direction

During the initial 90-day routine, MindForge rotates through three core exercises:
1. **Sudoku (9×9):** Logical reasoning via deterministically validated puzzles.
2. **Icon / Emoji Spatial Memory (3×3):** Positional and visual recall from a curated ~100-icon pool.
3. **Colour Reconstruction Memory (3×3):** Progressive spatial-colour memory from 1 up to 9 coloured positions.

If a user loses their streak by missing a day, they can **explicitly reset their routine from Day 1** and start again.

Future optional extensions (strictly **out of scope** for the initial build):
- Arithmetic challenges.
- Logical reasoning prompts.
- Pattern recognition exercises.
- Optional 4×4 colour reconstruction difficulty mode after substantial progression.
