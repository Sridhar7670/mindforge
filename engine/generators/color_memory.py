import hashlib
import json
import random
from typing import Any

COLOR_PALETTE = [
    {"name": "Red", "hex": "#ef4444"},
    {"name": "Orange", "hex": "#f97316"},
    {"name": "Amber", "hex": "#f59e0b"},
    {"name": "Green", "hex": "#22c55e"},
    {"name": "Teal", "hex": "#14b8a6"},
    {"name": "Blue", "hex": "#3b82f6"},
    {"name": "Indigo", "hex": "#6366f1"},
    {"name": "Purple", "hex": "#a855f7"},
    {"name": "Pink", "hex": "#ec4899"},
]


def generate_color_memory(
    recent_hashes: list[str] | None = None,
    seed: int | None = None,
) -> tuple[dict[str, Any], str]:
    """Generate a fixed 9-position 3x3 colour pattern for the daily session."""
    recent_set = set(recent_hashes or [])
    rng = random.Random(seed)

    pattern: list[str] = []
    config_hash = ""

    for _ in range(20):
        chosen = [c["hex"] for c in COLOR_PALETTE]
        rng.shuffle(chosen)
        config_hash = "sha256:" + hashlib.sha256(
            json.dumps(chosen, separators=(",", ":")).encode("utf-8")
        ).hexdigest()
        pattern = chosen
        if config_hash not in recent_set:
            break

    return {
        "palette": COLOR_PALETTE,
        "pattern": pattern,
        "totalStages": 9,
    }, config_hash
