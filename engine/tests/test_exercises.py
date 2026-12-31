from generators.color_memory import generate_color_memory
from generators.sudoku import generate_sudoku
from generators.visual_memory import generate_visual_memory
from main import INTERNAL_API_KEY, select_and_generate
from schemas.exercises import ColorPlacement, SelectionContext
from exercise_selectors.rule_based import select_exercise
from validators.color_memory import validate_color_stage
from validators.sudoku import is_valid_sudoku_puzzle
from validators.visual_memory import validate_visual_memory_answer


def test_sudoku_has_unique_solution() -> None:
    payload, config_hash = generate_sudoku(difficulty="easy", seed=42)
    assert len(payload["grid"]) == 9
    assert is_valid_sudoku_puzzle(payload["grid"]) is True
    assert config_hash.startswith("sha256:")


def test_visual_memory_generates_9_unique_icons_and_valid_questions() -> None:
    pool = [{"id": f"ic-{i}", "label": f"Icon {i}", "icon_key": f"ic-{i}"} for i in range(20)]
    payload, _ = generate_visual_memory(icon_pool=pool, seed=7)
    grid = payload["grid"]
    assert len(grid) == 9
    assert len({cell["iconId"] for cell in grid}) == 9

    for q in payload["questions"]:
        res = validate_visual_memory_answer(q, q["correctAnswer"])
        assert res.correct is True


def test_color_memory_stage_lock_and_reset() -> None:
    payload, _ = generate_color_memory(seed=11)
    pattern = payload["pattern"]
    assert len(pattern) == 9

    # Stage 2: 1 right, 1 wrong -> locks 0, not complete
    res1 = validate_color_stage(
        pattern,
        stage=2,
        placements=[
            ColorPlacement(position_index=0, color_hex=pattern[0]),
            ColorPlacement(position_index=1, color_hex="#000000"),
        ],
    )
    assert res1.locked_positions == [0]
    assert res1.stage_complete is False
    assert res1.board_reset_required is False

    # Stage 2: both right -> complete & requires board reset for stage 3
    res2 = validate_color_stage(
        pattern,
        stage=2,
        placements=[
            ColorPlacement(position_index=0, color_hex=pattern[0]),
            ColorPlacement(position_index=1, color_hex=pattern[1]),
        ],
    )
    assert res2.stage_complete is True
    assert res2.next_stage == 3
    assert res2.board_reset_required is True


def test_rule_based_selector_avoids_last_exercise() -> None:
    ctx = SelectionContext(
        routine_day=4,
        current_streak=3,
        last_exercise="sudoku",
        recent_exercises=["sudoku", "visual_memory"],
    )
    selected, _ = select_exercise(ctx)
    assert selected == "color_memory"


def test_select_and_generate_honors_force_exercise() -> None:
    ctx = SelectionContext(
        routine_day=1,
        current_streak=0,
        force_exercise="color_memory",
    )
    res = select_and_generate(ctx, x_internal_api_key=INTERNAL_API_KEY or None)
    assert res.exercise_type == "color_memory"
    assert res.selection_mode == "user_choice"
    assert len(res.payload["pattern"]) == 9
