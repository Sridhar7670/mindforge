from typing import Protocol


class LLMProvider(Protocol):
    """Minimal provider protocol for recommending the next exercise type."""

    def recommend_exercise(self, prompt: str, timeout_sec: float = 5.0) -> str:
        """Return raw model text containing the recommended exercise identifier."""
        ...
