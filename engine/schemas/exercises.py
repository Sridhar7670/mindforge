from typing import Any, Literal
from pydantic import BaseModel, Field

ExerciseType = Literal["sudoku", "visual_memory", "color_memory"]
SudokuDifficulty = Literal["easy", "medium", "hard"]


class IconItem(BaseModel):
    id: str
    label: str
    icon_key: str


class DifficultyParams(BaseModel):
    sudoku_difficulty: SudokuDifficulty = "easy"
    visual_memory_observation_sec: int = 30
    color_memory_observation_sec: int = 60


class AIConfig(BaseModel):
    provider: Literal["gemini", "openrouter", "nvidia", "openai_compatible"] = "gemini"
    model: str = "gemini-2.0-flash"
    api_key: str
    base_url: str | None = None


class SelectionContext(BaseModel):
    routine_day: int = Field(ge=1)
    current_streak: int = Field(ge=0)
    last_exercise: ExerciseType | None = None
    available_exercises: list[ExerciseType] = Field(
        default_factory=lambda: ["sudoku", "visual_memory", "color_memory"]
    )
    recent_exercises: list[ExerciseType] = Field(default_factory=list)
    recent_config_hashes: list[str] = Field(default_factory=list)
    difficulty_params: DifficultyParams = Field(default_factory=DifficultyParams)
    icon_pool: list[IconItem] = Field(default_factory=list)
    ai_config: AIConfig | None = None
    force_exercise: ExerciseType | None = None


class SelectAndGenerateResponse(BaseModel):
    exercise_type: ExerciseType
    selection_mode: Literal["deterministic", "agent", "fallback", "user_choice"] = "deterministic"
    selection_reason: str
    config_hash: str
    observation_duration_sec: int | None = None
    payload: dict[str, Any]


class ValidateVisualMemoryRequest(BaseModel):
    board: list[dict[str, Any]]
    question: dict[str, Any]
    answer: str


class ValidateVisualMemoryResponse(BaseModel):
    question_id: str
    correct: bool
    correct_answer: str


class ColorPlacement(BaseModel):
    position_index: int = Field(ge=0, le=8)
    color_hex: str


class ValidateColorStageRequest(BaseModel):
    pattern: list[str] = Field(min_length=9, max_length=9)
    stage: int = Field(ge=1, le=9)
    placements: list[ColorPlacement]


class ValidateColorStageResponse(BaseModel):
    stage: int
    locked_positions: list[int]
    stage_complete: bool
    next_stage: int
    board_reset_required: bool
    session_complete: bool
