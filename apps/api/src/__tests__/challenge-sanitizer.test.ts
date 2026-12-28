import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  type ChallengeRecord,
  sanitizeChallengeForClient,
} from "../services/challenge-sanitizer";

describe("sanitizeChallengeForClient", () => {
  it("strips correctAnswer and correct_answer from visual_memory questions", () => {
    const row: ChallengeRecord = {
      id: "11111111-1111-1111-1111-111111111111",
      user_id: "22222222-2222-2222-2222-222222222222",
      challenge_date: new Date(2026, 11, 27),
      routine_day: 2,
      exercise_type: "visual_memory",
      config_hash: "sha256:abc",
      status: "pending",
      selection_mode: "deterministic",
      selection_reason: "Rotated",
      observation_duration_sec: 30,
      payload: {
        grid: [],
        questions: [
          {
            id: "q1",
            prompt: "Which icon was at row 1, col 1?",
            correctAnswer: "anchor",
            correct_answer: "anchor",
          },
        ],
      },
      session_state: { answeredIds: [] },
      completed_at: null,
    };

    const sanitized = sanitizeChallengeForClient(row);
    assert.equal(sanitized.challengeDate, "2026-12-27");

    const questions = sanitized.payload.questions as Array<Record<string, unknown>>;
    assert.equal(questions.length, 1);
    assert.equal("correctAnswer" in questions[0], false);
    assert.equal("correct_answer" in questions[0], false);
    assert.equal(questions[0].prompt, "Which icon was at row 1, col 1?");

    // Original row payload remains untouched
    const originalQuestions = row.payload.questions as Array<Record<string, unknown>>;
    assert.equal(originalQuestions[0].correctAnswer, "anchor");
  });
});
