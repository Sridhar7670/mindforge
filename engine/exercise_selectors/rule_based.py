from schemas.exercises import ExerciseType, SelectionContext


def select_exercise(context: SelectionContext) -> tuple[ExerciseType, str]:
    """Deterministic Rule-Based Exercise Selector (Classic Mode default)."""
    available = context.available_exercises
    if not available:
        return "sudoku", "Defaulted to sudoku."

    if context.current_streak == 0 and "sudoku" in available and context.last_exercise != "sudoku":
        return "sudoku", "Starting routine with Sudoku."

    candidates = [ex for ex in available if ex != context.last_exercise] or available

    # Prefer exercises not seen in recent_exercises; otherwise pick least recently used.
    for ex in candidates:
        if ex not in context.recent_exercises:
            return ex, f"Selected {ex} (not in recent history)."

    # recent_exercises is ordered most-recent-first; pick the one with highest index.
    selected = max(candidates, key=lambda ex: context.recent_exercises.index(ex))
    return selected, f"Rotated to least recently used exercise: {selected}."
