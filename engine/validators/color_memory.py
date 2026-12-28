from schemas.exercises import ColorPlacement, ValidateColorStageResponse


def validate_color_stage(
    pattern: list[str], stage: int, placements: list[ColorPlacement]
) -> ValidateColorStageResponse:
    """Validate placements for stage `k` (1..9).

    In stage `k`, positions `0..k-1` are the active target positions.
    Correctly placed colours lock within the active stage; once all `k`
    positions are correct, `board_reset_required` is True for stage `k + 1`.
    """
    placed_map = {p.position_index: p.color_hex for p in placements}
    locked_positions = [
        idx
        for idx in range(stage)
        if placed_map.get(idx, "").lower() == pattern[idx].lower()
    ]

    stage_complete = len(locked_positions) == stage
    session_complete = stage_complete and stage == 9
    next_stage = stage + 1 if (stage_complete and stage < 9) else stage
    board_reset_required = stage_complete and stage < 9

    return ValidateColorStageResponse(
        stage=stage,
        locked_positions=locked_positions,
        stage_complete=stage_complete,
        next_stage=next_stage,
        board_reset_required=board_reset_required,
        session_complete=session_complete,
    )
