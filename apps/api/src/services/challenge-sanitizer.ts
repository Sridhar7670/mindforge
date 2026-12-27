import { toYmdString } from "./dates";

export interface ChallengeRecord {
  id: string;
  user_id: string;
  challenge_date: string | Date;
  routine_day: number;
  exercise_type: "sudoku" | "visual_memory" | "color_memory";
  config_hash: string;
  status: "pending" | "completed";
  selection_mode: string;
  selection_reason: string | null;
  observation_duration_sec: number | null;
  payload: Record<string, unknown>;
  session_state: Record<string, unknown>;
  completed_at: Date | null;
}

export function sanitizeChallengeForClient(row: ChallengeRecord) {
  let publicPayload = row.payload;
  if (row.exercise_type === "visual_memory" && Array.isArray(row.payload.questions)) {
    publicPayload = {
      ...row.payload,
      questions: (row.payload.questions as Array<Record<string, unknown>>).map(
        ({ correctAnswer: _omit, correct_answer: _omitSnake, ...rest }) => rest
      ),
    };
  }

  return {
    id: row.id,
    challengeDate: toYmdString(row.challenge_date),
    routineDay: row.routine_day,
    exerciseType: row.exercise_type,
    status: row.status,
    observationDurationSec: row.observation_duration_sec,
    payload: publicPayload,
    sessionState: row.session_state,
    selectionMode: row.selection_mode,
    completedAt: row.completed_at,
  };
}
