import os
from fastapi import FastAPI, Header, HTTPException

from generators.color_memory import generate_color_memory
from generators.sudoku import generate_sudoku
from generators.visual_memory import generate_visual_memory
from schemas.exercises import (
    SelectAndGenerateResponse,
    SelectionContext,
    ValidateColorStageRequest,
    ValidateColorStageResponse,
    ValidateVisualMemoryRequest,
    ValidateVisualMemoryResponse,
)
from exercise_selectors.ai_selector import select_exercise_with_optional_ai
from validators.color_memory import validate_color_stage
from validators.visual_memory import validate_visual_memory_answer

app = FastAPI(title="MindForge Engine", version="0.2.0")

INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "")


def _verify_internal_key(x_internal_api_key: str | None) -> None:
    if INTERNAL_API_KEY and x_internal_api_key != INTERNAL_API_KEY:
        raise HTTPException(status_code=403, detail="Invalid internal API key")


@app.get("/health")
def health() -> dict[str, str]:
    """Liveness check for Docker and Express API."""
    return {"status": "ok"}


@app.post("/internal/select-and-generate", response_model=SelectAndGenerateResponse)
def select_and_generate(
    context: SelectionContext,
    x_internal_api_key: str | None = Header(default=None),
) -> SelectAndGenerateResponse:
    _verify_internal_key(x_internal_api_key)
    if context.force_exercise is not None:
        exercise_type = context.force_exercise
        selection_mode = "user_choice"
        reason = f"User selected {exercise_type} using a weekly custom choice."
    else:
        exercise_type, selection_mode, reason = select_exercise_with_optional_ai(context)

    if exercise_type == "sudoku":
        payload, config_hash = generate_sudoku(
            difficulty=context.difficulty_params.sudoku_difficulty
        )
        obs_sec = None
    elif exercise_type == "visual_memory":
        payload, config_hash = generate_visual_memory(
            icon_pool=[item.model_dump() for item in context.icon_pool],
            recent_hashes=context.recent_config_hashes,
        )
        obs_sec = context.difficulty_params.visual_memory_observation_sec
    else:
        payload, config_hash = generate_color_memory(
            recent_hashes=context.recent_config_hashes
        )
        obs_sec = context.difficulty_params.color_memory_observation_sec

    return SelectAndGenerateResponse(
        exercise_type=exercise_type,
        selection_mode=selection_mode,
        selection_reason=reason,
        config_hash=config_hash,
        observation_duration_sec=obs_sec,
        payload=payload,
    )


@app.post("/internal/validate/visual-memory", response_model=ValidateVisualMemoryResponse)
def validate_visual_memory(
    req: ValidateVisualMemoryRequest,
    x_internal_api_key: str | None = Header(default=None),
) -> ValidateVisualMemoryResponse:
    _verify_internal_key(x_internal_api_key)
    return validate_visual_memory_answer(req.question, req.answer)


@app.post("/internal/validate/color-memory", response_model=ValidateColorStageResponse)
def validate_color_memory(
    req: ValidateColorStageRequest,
    x_internal_api_key: str | None = Header(default=None),
) -> ValidateColorStageResponse:
    _verify_internal_key(x_internal_api_key)
    return validate_color_stage(req.pattern, req.stage, req.placements)
