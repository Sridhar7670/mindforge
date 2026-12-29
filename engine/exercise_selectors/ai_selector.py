import json
from typing import Literal

from exercise_selectors.rule_based import select_exercise as select_rule_based
from providers.base import LLMProvider
from providers.factory import create_provider
from schemas.exercises import ExerciseType, SelectionContext

SelectionMode = Literal["deterministic", "agent", "fallback"]


def _build_prompt(context: SelectionContext) -> str:
    allowed = ", ".join(context.available_exercises)
    recent = ", ".join(context.recent_exercises[:5]) or "none"
    return (
        f"Pick one next daily exercise from: [{allowed}].\n"
        f"Context: routine_day={context.routine_day}, "
        f"current_streak={context.current_streak}, "
        f"last_exercise={context.last_exercise or 'none'}, "
        f"recent_exercises=[{recent}].\n"
        f'Respond strictly as JSON: {{"exercise_type": "<one allowed>", "reason": "<short sentence>"}}'
    )


def _parse_recommendation(
    raw: str, available: list[ExerciseType]
) -> tuple[ExerciseType, str]:
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.startswith("json"):
            cleaned = cleaned[4:].strip()

    data = json.loads(cleaned)
    chosen = data.get("exercise_type")
    if chosen not in available:
        raise ValueError(f"Invalid recommended exercise: {chosen!r}")
    reason = str(data.get("reason") or f"AI recommended {chosen}.").strip()[:200]
    return chosen, reason


def select_exercise_with_optional_ai(
    context: SelectionContext,
    provider_override: LLMProvider | None = None,
    timeout_sec: float = 5.0,
) -> tuple[ExerciseType, SelectionMode, str]:
    """Select an exercise using Classic Mode by default, or optional BYOK AI.

    Always falls back automatically to the Python Rule-Based Exercise Selector
    on missing key, timeout, quota error, or invalid output.
    """
    ai_cfg = context.ai_config
    if provider_override is None and (ai_cfg is None or not ai_cfg.api_key):
        ex, reason = select_rule_based(context)
        return ex, "deterministic", reason

    try:
        provider = provider_override or create_provider(
            provider_name=ai_cfg.provider,  # type: ignore[union-attr]
            api_key=ai_cfg.api_key,  # type: ignore[union-attr]
            model=ai_cfg.model,  # type: ignore[union-attr]
            base_url=ai_cfg.base_url,  # type: ignore[union-attr]
        )
        raw = provider.recommend_exercise(_build_prompt(context), timeout_sec=timeout_sec)
        ex, reason = _parse_recommendation(raw, context.available_exercises)
        return ex, "agent", reason
    except Exception:
        ex, reason = select_rule_based(context)
        return (
            ex,
            "fallback",
            f"Fallback to Classic Mode (AI unavailable or invalid response). {reason}",
        )
