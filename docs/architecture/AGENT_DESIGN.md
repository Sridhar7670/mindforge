# Exercise Selection Design — MindForge

MindForge uses a **hybrid exercise-selection architecture**:
- **Classic Mode (Default):** A deterministic **Rule-Based Exercise Selector** (`engine/exercise_selectors/rule_based.py`). Works 100% without any LLM API key or external AI cost.
- **AI-Assisted Mode (Optional — BYOK):** Users can optionally enable an **AI-Assisted Exercise Selector** (`engine/exercise_selectors/ai_selector.py`) using their own provider, model, and API key (e.g., Google Gemini, OpenRouter, NVIDIA, or OpenAI-compatible via `engine/providers/`).

> **Naming & scope rule:** Simple Python `if/else` logic is called the **Rule-Based Exercise Selector** (not an "AI agent"). No LangChain, LangGraph, RAG, embeddings, or vector databases.

---

## 1. Responsibilities & Strict Boundaries

### Selectors (`engine/exercise_selectors/`) MUST:
- Accept **only** the structured context object constructed by `apps/api`.
- Consider `current_streak`, `last_exercise`, `available_exercises`, `progression_stage` (`routine_day`), `recent_exercises`, and `recent_config_hashes`.
- Return a valid exercise type from `available_exercises` plus a short `selection_reason`.
- Stay separate from `engine/generators/` (selection decides *what*; generators build *how*).

### Selectors (and Optional LLMs) MUST NEVER:
- Connect to PostgreSQL or execute SQL.
- Retrieve user streaks, profiles, or history directly.
- Modify user records or persist challenges.
- Generate or certify Sudoku puzzles (deterministic Python only).
- Return free-form unstructured prose to the frontend.

---

## 2. Classic Mode: Rule-Based Exercise Selector (Default)

Uses straightforward conditional logic on backend-provided context:
1. If `current_streak == 0`, start with `"sudoku"` (when available).
2. Exclude `last_exercise` when multiple exercises are available.
3. Rotate toward the least recently completed exercise.
4. Pass the chosen exercise type to `engine/generators/` to build and validate the challenge.

---

## 3. AI-Assisted Mode (Optional — BYOK)

When a user enables AI-assisted selection:
- **Modular providers (`engine/providers/`):** Abstracted behind a small provider interface so Gemini, NVIDIA, or other providers can be added without touching generators.
- **Bounded role:** The LLM receives only the non-PII structured context and **recommends** one exercise type from `available_exercises`.
- **Automatic fallback:** Bounded timeouts and retries apply. If the API key is missing/invalid, quota is exhausted, the provider is unreachable, or the output is invalid, `engine` **automatically falls back** to the Rule-Based Exercise Selector and continues challenge generation.

---

## 4. User-Provided API Keys (BYOK Security)

- **Never** store user API keys in plaintext in PostgreSQL.
- **Never** return stored API keys to frontend JavaScript after submission.
- **Never** log API keys.
- If persisted per user, encrypt server-side using an application encryption key stored **outside** the database, and allow users to replace or delete their key.
- If per-user encrypted storage threatens the 2–3 day deadline, defer persistent BYOK settings and use a server-side environment variable for initial deployment.

---

## 5. Selection Flow

```mermaid
flowchart TD
    In["Context from Express API"] --> Mode{"AI Mode Enabled & Key Present?"}
    Mode -->|No| RB["Rule-Based Exercise Selector (Default)"]
    Mode -->|Yes| AI["AI-Assisted Selector (Provider Adapter)"]
    AI --> Valid{"Valid & Allowed Exercise?"}
    Valid -->|Yes| Gen["Invoke Deterministic Generator"]
    Valid -->|No / Error / Quota| RB
    RB --> Gen
    Gen --> Val["Internal Deterministic Validation"]
    Val --> Out["Structured JSON Response"]
```
