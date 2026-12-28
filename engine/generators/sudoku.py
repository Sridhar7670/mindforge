import hashlib
import json
import random
from typing import Literal

from validators.sudoku import count_solutions, is_valid_placement, is_valid_sudoku_puzzle

DIFFICULTY_CLUES: dict[Literal["easy", "medium", "hard"], int] = {
    "easy": 40,
    "medium": 32,
    "hard": 26,
}


def _fill_board(grid: list[list[int]], rng: random.Random) -> bool:
    for r in range(9):
        for c in range(9):
            if grid[r][c] == 0:
                nums = list(range(1, 10))
                rng.shuffle(nums)
                for num in nums:
                    if is_valid_placement(grid, r, c, num):
                        grid[r][c] = num
                        if _fill_board(grid, rng):
                            return True
                        grid[r][c] = 0
                return False
    return True


def generate_sudoku(
    difficulty: Literal["easy", "medium", "hard"] = "easy",
    seed: int | None = None,
) -> tuple[dict, str]:
    """Generate a valid 9x9 Sudoku puzzle with strictly 1 unique solution."""
    rng = random.Random(seed)
    board = [[0] * 9 for _ in range(9)]
    _fill_board(board, rng)

    target_clues = DIFFICULTY_CLUES[difficulty]
    positions = [(r, c) for r in range(9) for c in range(9)]
    rng.shuffle(positions)

    clues = 81
    for r, c in positions:
        if clues <= target_clues:
            break
        backup = board[r][c]
        board[r][c] = 0
        working = [row[:] for row in board]
        if count_solutions(working, limit=2) != 1:
            board[r][c] = backup
        else:
            clues -= 1

    if not is_valid_sudoku_puzzle(board):
        raise RuntimeError("Generated Sudoku failed internal uniqueness validation")

    payload = {
        "grid": board,
        "difficulty": difficulty,
        "clueCount": clues,
    }
    config_hash = "sha256:" + hashlib.sha256(
        json.dumps(board, separators=(",", ":")).encode("utf-8")
    ).hexdigest()
    return payload, config_hash
