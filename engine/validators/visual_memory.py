from schemas.exercises import ValidateVisualMemoryResponse


def validate_visual_memory_answer(
    question: dict, answer: str
) -> ValidateVisualMemoryResponse:
    correct_answer = str(question.get("correctAnswer", ""))
    return ValidateVisualMemoryResponse(
        question_id=str(question.get("id", "")),
        correct=(answer == correct_answer),
        correct_answer=correct_answer,
    )
