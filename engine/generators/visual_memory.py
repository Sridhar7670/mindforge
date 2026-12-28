import hashlib
import json
import random
from typing import Any

CELL_LABELS = [
    "top-left",
    "top-centre",
    "top-right",
    "middle-left",
    "centre",
    "middle-right",
    "bottom-left",
    "bottom-centre",
    "bottom-right",
]

BG_PALETTE = [
    {"name": "Red", "hex": "#ef4444"},
    {"name": "Blue", "hex": "#3b82f6"},
    {"name": "Green", "hex": "#22c55e"},
    {"name": "Amber", "hex": "#f59e0b"},
    {"name": "Purple", "hex": "#a855f7"},
    {"name": "Teal", "hex": "#14b8a6"},
]

DEFAULT_FALLBACK_ICONS = [
    {"id": f"icon-{i}", "label": f"Icon {i}", "icon_key": f"icon-{i}"}
    for i in range(1, 13)
]


def generate_visual_memory(
    icon_pool: list[dict[str, str]],
    recent_hashes: list[str] | None = None,
    num_questions: int = 3,
    seed: int | None = None,
) -> tuple[dict[str, Any], str]:
    """Generate a 3x3 icon + background colour board and deterministic recall questions."""
    pool = icon_pool if len(icon_pool) >= 9 else DEFAULT_FALLBACK_ICONS
    recent_set = set(recent_hashes or [])
    rng = random.Random(seed)

    chosen_board: list[dict[str, Any]] = []
    config_hash = ""

    for _ in range(20):
        selected_icons = rng.sample(pool, 9)
        board = []
        for idx in range(9):
            bg = rng.choice(BG_PALETTE)
            board.append(
                {
                    "index": idx,
                    "row": idx // 3,
                    "col": idx % 3,
                    "positionLabel": CELL_LABELS[idx],
                    "iconId": selected_icons[idx]["id"],
                    "iconLabel": selected_icons[idx]["label"],
                    "iconKey": selected_icons[idx]["icon_key"],
                    "bgColorName": bg["name"],
                    "bgColorHex": bg["hex"],
                }
            )
        canonical = [(c["iconId"], c["bgColorName"]) for c in board]
        config_hash = "sha256:" + hashlib.sha256(
            json.dumps(canonical, separators=(",", ":")).encode("utf-8")
        ).hexdigest()
        chosen_board = board
        if config_hash not in recent_set:
            break

    questions = _build_questions(chosen_board, num_questions, rng)
    return {"grid": chosen_board, "questions": questions}, config_hash


def _build_questions(
    board: list[dict[str, Any]], num_questions: int, rng: random.Random
) -> list[dict[str, Any]]:
    candidates: list[dict[str, Any]] = []

    # Type 1: Which icon was in <position>?
    pos_indices = list(range(9))
    rng.shuffle(pos_indices)
    for idx in pos_indices[:2]:
        cell = board[idx]
        distractors = [c for c in board if c["index"] != idx]
        options = [cell] + rng.sample(distractors, 3)
        rng.shuffle(options)
        candidates.append(
            {
                "id": f"q-pos-{idx}",
                "prompt": f"Which icon was in the {cell['positionLabel']} cell?",
                "type": "icon",
                "targetIndex": idx,
                "correctAnswer": cell["iconId"],
                "options": [
                    {"value": o["iconId"], "label": o["iconLabel"], "iconKey": o["iconKey"]}
                    for o in options
                ],
            }
        )

    # Type 2: What colour was behind <icon>?
    colour_idx = pos_indices[2]
    cell = board[colour_idx]
    other_colours = [c for c in BG_PALETTE if c["name"] != cell["bgColorName"]]
    colour_opts = [{"name": cell["bgColorName"], "hex": cell["bgColorHex"]}] + rng.sample(
        other_colours, 3
    )
    rng.shuffle(colour_opts)
    candidates.append(
        {
            "id": f"q-col-{colour_idx}",
            "prompt": f"What colour was behind the {cell['iconLabel']} icon?",
            "type": "color",
            "targetIndex": colour_idx,
            "correctAnswer": cell["bgColorName"],
            "options": [
                {"value": c["name"], "label": c["name"], "hex": c["hex"]}
                for c in colour_opts
            ],
        }
    )

    return candidates[:num_questions]
