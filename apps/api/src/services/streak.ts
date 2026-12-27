import { diffCalendarDays, toYmdString } from "./dates";

export interface ProgressionState {
  routine_day: number;
  current_streak: number;
  longest_streak: number;
  last_completed_date: string | Date | null;
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  isStreakLost: boolean;
  routineDay: number;
}

export function buildStreakSummary(
  prog: ProgressionState,
  localToday: string
): StreakSummary {
  const last = prog.last_completed_date
    ? toYmdString(prog.last_completed_date)
    : null;
  const isStreakLost =
    last !== null && prog.current_streak > 0 && diffCalendarDays(last, localToday) > 1;

  return {
    currentStreak: isStreakLost ? 0 : prog.current_streak,
    longestStreak: prog.longest_streak,
    lastCompletedDate: last,
    isStreakLost,
    routineDay: prog.routine_day,
  };
}

export function calculateNextStreak(
  prog: ProgressionState,
  challengeYmd: string
): { newStreak: number; newLongest: number } {
  const lastYmd = prog.last_completed_date
    ? toYmdString(prog.last_completed_date)
    : null;

  let newStreak = 1;
  if (lastYmd === challengeYmd) {
    newStreak = Math.max(1, prog.current_streak);
  } else if (lastYmd && diffCalendarDays(lastYmd, challengeYmd) === 1) {
    newStreak = prog.current_streak + 1;
  }

  return {
    newStreak,
    newLongest: Math.max(prog.longest_streak, newStreak),
  };
}
