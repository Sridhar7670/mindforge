from exercise_selectors.ai_selector import select_exercise_with_optional_ai
from providers.factory import OPENROUTER_DEFAULT_BASE_URL, create_provider
from schemas.exercises import AIConfig, SelectionContext


class _FakeProvider:
    def __init__(self, response: str | None = None, error: Exception | None = None) -> None:
        self.response = response
        self.error = error

    def recommend_exercise(self, prompt: str, timeout_sec: float = 5.0) -> str:
        if self.error is not None:
            raise self.error
        return self.response or ""


def test_defaults_to_rule_based_when_no_ai_config() -> None:
    ctx = SelectionContext(
        routine_day=3,
        current_streak=2,
        last_exercise="sudoku",
        recent_exercises=["sudoku", "visual_memory"],
    )
    ex, mode, _ = select_exercise_with_optional_ai(ctx)
    assert mode == "deterministic"
    assert ex == "color_memory"


def test_ai_selector_returns_valid_recommendation() -> None:
    ctx = SelectionContext(
        routine_day=3,
        current_streak=2,
        last_exercise="sudoku",
        recent_exercises=["sudoku"],
        ai_config=AIConfig(provider="gemini", model="gemini-2.0-flash", api_key="k"),
    )
    fake = _FakeProvider('{"exercise_type": "visual_memory", "reason": "Good variety."}')
    ex, mode, reason = select_exercise_with_optional_ai(ctx, provider_override=fake)
    assert mode == "agent"
    assert ex == "visual_memory"
    assert "variety" in reason


def test_ai_selector_falls_back_on_invalid_exercise() -> None:
    ctx = SelectionContext(
        routine_day=3,
        current_streak=2,
        last_exercise="sudoku",
        recent_exercises=["sudoku", "visual_memory"],
        ai_config=AIConfig(provider="gemini", model="gemini-2.0-flash", api_key="k"),
    )
    fake = _FakeProvider('{"exercise_type": "chess", "reason": "Invalid."}')
    ex, mode, reason = select_exercise_with_optional_ai(ctx, provider_override=fake)
    assert mode == "fallback"
    assert ex == "color_memory"
    assert "Fallback" in reason


def test_openrouter_provider_factory() -> None:
    provider = create_provider("openrouter", api_key="or-key", model="")
    assert provider.model == "openrouter/free"
    assert provider.base_url == OPENROUTER_DEFAULT_BASE_URL


def test_ai_selector_falls_back_on_provider_error() -> None:
    ctx = SelectionContext(
        routine_day=3,
        current_streak=2,
        last_exercise="sudoku",
        recent_exercises=["sudoku", "visual_memory"],
        ai_config=AIConfig(provider="nvidia", model="meta/llama-3.1-8b-instruct", api_key="k"),
    )
    fake = _FakeProvider(error=TimeoutError("Provider timed out"))
    ex, mode, reason = select_exercise_with_optional_ai(ctx, provider_override=fake)
    assert mode == "fallback"
    assert ex == "color_memory"
    assert "Fallback" in reason


def test_openrouter_provider_factory() -> None:
    provider = create_provider("openrouter", api_key="or-key", model="")
    assert provider.model == "openrouter/free"
    assert provider.base_url == OPENROUTER_DEFAULT_BASE_URL
