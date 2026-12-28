import random


def is_valid_placement(grid: list[list[int]], row: int, col: int, num: int) -> bool:
    if num in grid[row]:
        return False
    for r in range(9):
        if grid[r][col] == num:
            return False
    box_r, box_c = (row // 3) * 3, (col // 3) * 3
    for r in range(box_r, box_r + 3):
        for c in range(box_c, box_c + 3):
            if grid[r][c] == num:
                return False
    return True


def count_solutions(grid: list[list[int]], limit: int = 2) -> int:
    """Count solutions up to `limit` using backtracking with MRV heuristic."""
    best_cell: tuple[int, int] | None = None
    best_candidates: list[int] = []

    for r in range(9):
        for c in range(9):
            if grid[r][c] == 0:
                candidates = [n for n in range(1, 10) if is_valid_placement(grid, r, c, n)]
                if not candidates:
                    return 0
                if best_cell is None or len(candidates) < len(best_candidates):
                    best_cell = (r, c)
                    best_candidates = candidates
                    if len(best_candidates) == 1:
                        break
        if best_cell is not None and len(best_candidates) == 1:
            break

    if best_cell is None:
        return 1

    r, c = best_cell
    total = 0
    for num in best_candidates:
        grid[r][c] = num
        total += count_solutions(grid, limit - total)
        grid[r][c] = 0
        if total >= limit:
            return total
    return total


def is_valid_sudoku_puzzle(grid: list[list[int]]) -> bool:
    if len(grid) != 9 or any(len(row) != 9 for row in grid):
        return False

    for r in range(9):
        for c in range(9):
            val = grid[r][c]
            if val < 0 or val > 9:
                return False
            if val != 0:
                grid[r][c] = 0
                ok = is_valid_placement(grid, r, c, val)
                grid[r][c] = val
                if not ok:
                    return False

    working = [row[:] for row in grid]
    return count_solutions(working, limit=2) == 1
