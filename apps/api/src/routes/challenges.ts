import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { pool } from "../db/pool";
import { type AuthenticatedRequest, requireAuth } from "../middleware/auth";
import {
  type ChallengeRecord,
  sanitizeChallengeForClient,
} from "../services/challenge-sanitizer";
import { decryptSecret } from "../services/crypto";
import { getLocalDateString, getLocalWeekStartYmd, toYmdString } from "../services/dates";
import {
  buildStreakSummary,
  calculateNextStreak,
  type ProgressionState,
} from "../services/streak";

export const challengesRouter = Router();
challengesRouter.use(requireAuth);

interface ProgressionRow extends ProgressionState {
  user_id: string;
  sudoku_difficulty: "easy" | "medium" | "hard";
  visual_memory_obs_sec: number;
  color_memory_obs_sec: number;
}

const uuidParamSchema = z.string().uuid();

async function callEngine<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const resp = await fetch(`${env.ENGINE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-API-Key": env.INTERNAL_API_KEY,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) {
      return null;
    }
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

const WEEKLY_CUSTOM_CHOICE_LIMIT = 3;

async function getWeeklyChoices(userId: string, localToday: string) {
  const weekStart = getLocalWeekStartYmd(localToday);
  const res = await pool.query<{ used: number }>(
    `SELECT COUNT(*)::int AS used
     FROM daily_challenges
     WHERE user_id = $1
       AND selection_mode = 'user_choice'
       AND challenge_date >= $2::date`,
    [userId, weekStart]
  );
  const used = res.rows[0]?.used ?? 0;
  return {
    limit: WEEKLY_CUSTOM_CHOICE_LIMIT,
    used,
    remaining: Math.max(0, WEEKLY_CUSTOM_CHOICE_LIMIT - used),
    weekStart,
  };
}

challengesRouter.get("/challenges/today", async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.sub;
    const userRes = await pool.query<{ timezone: string }>(
      "SELECT timezone FROM users WHERE id = $1",
      [userId]
    );
    if (!userRes.rows[0]) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "User not found" },
      });
      return;
    }

    const progRes = await pool.query<ProgressionRow>(
      "SELECT * FROM user_progression WHERE user_id = $1",
      [userId]
    );
    const prog = progRes.rows[0];
    if (!prog) {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "User progression not found" },
      });
      return;
    }

    const localToday = getLocalDateString(userRes.rows[0].timezone);

    const existingRes = await pool.query<ChallengeRecord>(
      `SELECT * FROM daily_challenges WHERE user_id = $1 AND challenge_date = $2::date`,
      [userId, localToday]
    );

    if (existingRes.rowCount && existingRes.rowCount > 0) {
      res.status(200).json({
        challenge: sanitizeChallengeForClient(existingRes.rows[0]),
        streak: buildStreakSummary(prog, localToday),
        weeklyChoices: await getWeeklyChoices(userId, localToday),
      });
      return;
    }

    const recentRes = await pool.query<{
      exercise_type: "sudoku" | "visual_memory" | "color_memory";
      config_hash: string;
    }>(
      `SELECT exercise_type, config_hash
       FROM daily_challenges
       WHERE user_id = $1
       ORDER BY challenge_date DESC
       LIMIT 14`,
      [userId]
    );

    const iconsRes = await pool.query<{ id: string; label: string; icon_key: string }>(
      "SELECT id, label, icon_key FROM memory_icons WHERE is_active = true"
    );

    let aiConfig:
      | { provider: string; model: string; api_key: string; base_url: string | null }
      | undefined;
    if (env.AI_ENCRYPTION_KEY) {
      const aiRes = await pool.query<{
        enabled: boolean;
        provider: string;
        model: string;
        base_url: string | null;
        api_key_encrypted: string | null;
      }>(
        `SELECT enabled, provider, model, base_url, api_key_encrypted
         FROM user_ai_settings WHERE user_id = $1`,
        [userId]
      );
      const aiRow = aiRes.rows[0];
      if (aiRow?.enabled && aiRow.api_key_encrypted) {
        try {
          aiConfig = {
            provider: aiRow.provider,
            model: aiRow.model,
            api_key: decryptSecret(aiRow.api_key_encrypted, env.AI_ENCRYPTION_KEY),
            base_url: aiRow.base_url,
          };
        } catch {
          // Never block daily challenge generation if decryption fails
          aiConfig = undefined;
        }
      }
    }

    const generated = await callEngine<{
      exercise_type: "sudoku" | "visual_memory" | "color_memory";
      selection_mode: string;
      selection_reason: string;
      config_hash: string;
      observation_duration_sec: number | null;
      payload: Record<string, unknown>;
    }>("/internal/select-and-generate", {
      routine_day: prog.routine_day,
      current_streak: buildStreakSummary(prog, localToday).currentStreak,
      last_exercise: recentRes.rows[0]?.exercise_type ?? null,
      available_exercises: ["sudoku", "visual_memory", "color_memory"],
      recent_exercises: recentRes.rows.map((r) => r.exercise_type),
      recent_config_hashes: recentRes.rows.map((r) => r.config_hash),
      difficulty_params: {
        sudoku_difficulty: prog.sudoku_difficulty,
        visual_memory_observation_sec: prog.visual_memory_obs_sec,
        color_memory_observation_sec: prog.color_memory_obs_sec,
      },
      icon_pool: iconsRes.rows,
      ...(aiConfig ? { ai_config: aiConfig } : {}),
    });

    if (!generated) {
      res.status(503).json({
        error: { code: "ENGINE_UNAVAILABLE", message: "Exercise engine unavailable" },
      });
      return;
    }

    const initialSessionState =
      generated.exercise_type === "color_memory"
        ? { currentStage: 1 }
        : generated.exercise_type === "visual_memory"
          ? { answeredIds: [] }
          : {};

    const insertRes = await pool.query<ChallengeRecord>(
      `INSERT INTO daily_challenges (
        user_id, challenge_date, routine_day, exercise_type, config_hash,
        selection_mode, selection_reason, observation_duration_sec, payload, session_state
      )
      VALUES ($1, $2::date, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)
      ON CONFLICT (user_id, challenge_date) DO NOTHING
      RETURNING *`,
      [
        userId,
        localToday,
        prog.routine_day,
        generated.exercise_type,
        generated.config_hash,
        generated.selection_mode,
        generated.selection_reason,
        generated.observation_duration_sec,
        JSON.stringify(generated.payload),
        JSON.stringify(initialSessionState),
      ]
    );

    const saved =
      insertRes.rows[0] ??
      (
        await pool.query<ChallengeRecord>(
          `SELECT * FROM daily_challenges WHERE user_id = $1 AND challenge_date = $2::date`,
          [userId, localToday]
        )
      ).rows[0];

    res.status(200).json({
      challenge: sanitizeChallengeForClient(saved),
      streak: buildStreakSummary(prog, localToday),
      weeklyChoices: await getWeeklyChoices(userId, localToday),
    });
  } catch (err) {
    next(err);
  }
});

const chooseExerciseSchema = z.object({
  exerciseType: z.enum(["sudoku", "visual_memory", "color_memory"]),
});

challengesRouter.post(
  "/challenges/today/choose",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = chooseExerciseSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Invalid exercise type" },
        });
        return;
      }

      const userId = req.user!.sub;
      const userRes = await pool.query<{ timezone: string }>(
        "SELECT timezone FROM users WHERE id = $1",
        [userId]
      );
      if (!userRes.rows[0]) {
        res.status(401).json({
          error: { code: "UNAUTHENTICATED", message: "User not found" },
        });
        return;
      }

      const progRes = await pool.query<ProgressionRow>(
        "SELECT * FROM user_progression WHERE user_id = $1",
        [userId]
      );
      const prog = progRes.rows[0];
      if (!prog) {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "User progression not found" },
        });
        return;
      }

      const localToday = getLocalDateString(userRes.rows[0].timezone);
      const existingRes = await pool.query<ChallengeRecord>(
        `SELECT * FROM daily_challenges WHERE user_id = $1 AND challenge_date = $2::date`,
        [userId, localToday]
      );
      const existing = existingRes.rows[0];

      if (existing?.status === "completed") {
        res.status(409).json({
          error: {
            code: "ALREADY_COMPLETED",
            message: "Today's challenge is already completed.",
          },
        });
        return;
      }

      const weekly = await getWeeklyChoices(userId, localToday);
      const alreadyChoseToday = existing?.selection_mode === "user_choice";
      if (!alreadyChoseToday && weekly.remaining <= 0) {
        res.status(403).json({
          error: {
            code: "WEEKLY_CHOICE_LIMIT",
            message:
              "You have used all 3 custom choices for this week. Follow the MindForge plan until Monday.",
          },
        });
        return;
      }

      const recentRes = await pool.query<{
        exercise_type: "sudoku" | "visual_memory" | "color_memory";
        config_hash: string;
      }>(
        `SELECT exercise_type, config_hash
         FROM daily_challenges
         WHERE user_id = $1
         ORDER BY challenge_date DESC
         LIMIT 14`,
        [userId]
      );

      const iconsRes = await pool.query<{ id: string; label: string; icon_key: string }>(
        "SELECT id, label, icon_key FROM memory_icons WHERE is_active = true"
      );

      const generated = await callEngine<{
        exercise_type: "sudoku" | "visual_memory" | "color_memory";
        selection_mode: string;
        selection_reason: string;
        config_hash: string;
        observation_duration_sec: number | null;
        payload: Record<string, unknown>;
      }>("/internal/select-and-generate", {
        routine_day: prog.routine_day,
        current_streak: buildStreakSummary(prog, localToday).currentStreak,
        last_exercise: recentRes.rows[0]?.exercise_type ?? null,
        available_exercises: ["sudoku", "visual_memory", "color_memory"],
        recent_exercises: recentRes.rows.map((r) => r.exercise_type),
        recent_config_hashes: recentRes.rows.map((r) => r.config_hash),
        difficulty_params: {
          sudoku_difficulty: prog.sudoku_difficulty,
          visual_memory_observation_sec: prog.visual_memory_obs_sec,
          color_memory_observation_sec: prog.color_memory_obs_sec,
        },
        icon_pool: iconsRes.rows,
        force_exercise: parsed.data.exerciseType,
      });

      if (!generated) {
        res.status(503).json({
          error: { code: "ENGINE_UNAVAILABLE", message: "Exercise engine unavailable" },
        });
        return;
      }

      const initialSessionState =
        generated.exercise_type === "color_memory"
          ? { currentStage: 1 }
          : generated.exercise_type === "visual_memory"
            ? { answeredIds: [] }
            : {};

      const savedRes = await pool.query<ChallengeRecord>(
        `INSERT INTO daily_challenges (
          user_id, challenge_date, routine_day, exercise_type, config_hash,
          selection_mode, selection_reason, observation_duration_sec, payload, session_state
        )
        VALUES ($1, $2::date, $3, $4, $5, 'user_choice', $6, $7, $8::jsonb, $9::jsonb)
        ON CONFLICT (user_id, challenge_date) DO UPDATE SET
          exercise_type = EXCLUDED.exercise_type,
          config_hash = EXCLUDED.config_hash,
          selection_mode = 'user_choice',
          selection_reason = EXCLUDED.selection_reason,
          observation_duration_sec = EXCLUDED.observation_duration_sec,
          payload = EXCLUDED.payload,
          session_state = EXCLUDED.session_state,
          updated_at = now()
        RETURNING *`,
        [
          userId,
          localToday,
          prog.routine_day,
          generated.exercise_type,
          generated.config_hash,
          generated.selection_reason,
          generated.observation_duration_sec,
          JSON.stringify(generated.payload),
          JSON.stringify(initialSessionState),
        ]
      );

      res.status(200).json({
        challenge: sanitizeChallengeForClient(savedRes.rows[0]),
        streak: buildStreakSummary(prog, localToday),
        weeklyChoices: await getWeeklyChoices(userId, localToday),
      });
    } catch (err) {
      next(err);
    }
  }
);

challengesRouter.get("/challenges/:id", async (req: AuthenticatedRequest, res, next) => {
  try {
    const idParsed = uuidParamSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json({
        error: { code: "VALIDATION_ERROR", message: "Invalid challenge ID" },
      });
      return;
    }

    const rowRes = await pool.query<ChallengeRecord>(
      "SELECT * FROM daily_challenges WHERE id = $1 AND user_id = $2",
      [idParsed.data, req.user!.sub]
    );
    const challenge = rowRes.rows[0];
    if (!challenge) {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "Challenge not found" },
      });
      return;
    }

    res.status(200).json({ challenge: sanitizeChallengeForClient(challenge) });
  } catch (err) {
    next(err);
  }
});

const verifyRecallSchema = z.object({
  questionId: z.string().min(1),
  answer: z.string().min(1),
});

challengesRouter.post(
  "/challenges/:id/verify-recall",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const idParsed = uuidParamSchema.safeParse(req.params.id);
      if (!idParsed.success) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Invalid challenge ID" },
        });
        return;
      }

      const parsed = verifyRecallSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Invalid recall payload" },
        });
        return;
      }

      const rowRes = await pool.query<ChallengeRecord>(
        "SELECT * FROM daily_challenges WHERE id = $1 AND user_id = $2",
        [idParsed.data, req.user!.sub]
      );
      const challenge = rowRes.rows[0];
      if (!challenge || challenge.exercise_type !== "visual_memory") {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Visual memory challenge not found" },
        });
        return;
      }

      const questions = (challenge.payload.questions as Array<Record<string, unknown>>) || [];
      const question = questions.find((q) => q.id === parsed.data.questionId);
      if (!question) {
        res.status(404).json({
          error: { code: "QUESTION_NOT_FOUND", message: "Question not found" },
        });
        return;
      }

      const result = await callEngine<{
        question_id: string;
        correct: boolean;
        correct_answer: string;
      }>("/internal/validate/visual-memory", {
        board: challenge.payload.grid,
        question,
        answer: parsed.data.answer,
      });

      if (!result) {
        res.status(503).json({
          error: { code: "ENGINE_UNAVAILABLE", message: "Validation engine unavailable" },
        });
        return;
      }

      const prevAnswered = Array.isArray(challenge.session_state.answeredIds)
        ? (challenge.session_state.answeredIds as string[])
        : [];
      const nextAnswered = Array.from(new Set([...prevAnswered, result.question_id]));

      await pool.query(
        `UPDATE daily_challenges
         SET session_state = $1::jsonb, updated_at = now()
         WHERE id = $2`,
        [JSON.stringify({ ...challenge.session_state, answeredIds: nextAnswered }), challenge.id]
      );

      res.status(200).json({
        questionId: result.question_id,
        correct: result.correct,
        correctAnswer: result.correct_answer,
        allAnswered: nextAnswered.length >= questions.length,
      });
    } catch (err) {
      next(err);
    }
  }
);

const verifyColorSchema = z.object({
  stage: z.number().int().min(1).max(9),
  placements: z.array(
    z.object({
      positionIndex: z.number().int().min(0).max(8),
      colorHex: z.string().min(1),
    })
  ),
});

challengesRouter.post(
  "/challenges/:id/verify-color-stage",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const idParsed = uuidParamSchema.safeParse(req.params.id);
      if (!idParsed.success) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Invalid challenge ID" },
        });
        return;
      }

      const parsed = verifyColorSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Invalid stage payload" },
        });
        return;
      }

      const rowRes = await pool.query<ChallengeRecord>(
        "SELECT * FROM daily_challenges WHERE id = $1 AND user_id = $2",
        [idParsed.data, req.user!.sub]
      );
      const challenge = rowRes.rows[0];
      if (!challenge || challenge.exercise_type !== "color_memory") {
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "Colour memory challenge not found" },
        });
        return;
      }

      const result = await callEngine<{
        stage: number;
        locked_positions: number[];
        stage_complete: boolean;
        next_stage: number;
        board_reset_required: boolean;
        session_complete: boolean;
      }>("/internal/validate/color-memory", {
        pattern: challenge.payload.pattern,
        stage: parsed.data.stage,
        placements: parsed.data.placements.map((p) => ({
          position_index: p.positionIndex,
          color_hex: p.colorHex,
        })),
      });

      if (!result) {
        res.status(503).json({
          error: { code: "ENGINE_UNAVAILABLE", message: "Validation engine unavailable" },
        });
        return;
      }

      await pool.query(
        `UPDATE daily_challenges
         SET session_state = $1::jsonb, updated_at = now()
         WHERE id = $2`,
        [
          JSON.stringify({
            ...challenge.session_state,
            currentStage: result.next_stage,
            sessionComplete: result.session_complete,
          }),
          challenge.id,
        ]
      );

      res.status(200).json({
        stage: result.stage,
        lockedPositions: result.locked_positions,
        stageComplete: result.stage_complete,
        nextStage: result.next_stage,
        boardResetRequired: result.board_reset_required,
        sessionComplete: result.session_complete,
      });
    } catch (err) {
      next(err);
    }
  }
);

challengesRouter.post(
  "/challenges/:id/complete",
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const idParsed = uuidParamSchema.safeParse(req.params.id);
      if (!idParsed.success) {
        res.status(400).json({
          error: { code: "VALIDATION_ERROR", message: "Invalid challenge ID" },
        });
        return;
      }

      const userId = req.user!.sub;
      const userRes = await pool.query<{ timezone: string }>(
        "SELECT timezone FROM users WHERE id = $1",
        [userId]
      );
      if (!userRes.rows[0]) {
        res.status(401).json({
          error: { code: "UNAUTHENTICATED", message: "User not found" },
        });
        return;
      }
      const localToday = getLocalDateString(userRes.rows[0].timezone);

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        const rowRes = await client.query<ChallengeRecord>(
          "SELECT * FROM daily_challenges WHERE id = $1 AND user_id = $2 FOR UPDATE",
          [idParsed.data, userId]
        );
        let challenge = rowRes.rows[0];
        if (!challenge) {
          await client.query("ROLLBACK");
          res.status(404).json({
            error: { code: "NOT_FOUND", message: "Challenge not found" },
          });
          return;
        }

        const progRes = await client.query<ProgressionRow>(
          "SELECT * FROM user_progression WHERE user_id = $1 FOR UPDATE",
          [userId]
        );
        let prog = progRes.rows[0];
        if (!prog) {
          await client.query("ROLLBACK");
          res.status(404).json({
            error: { code: "NOT_FOUND", message: "User progression not found" },
          });
          return;
        }

        if (challenge.status !== "completed") {
          const challengeYmd = toYmdString(challenge.challenge_date);
          const { newStreak, newLongest } = calculateNextStreak(prog, challengeYmd);

          const updatedChallenge = await client.query<ChallengeRecord>(
            `UPDATE daily_challenges
             SET status = 'completed', completed_at = now(), updated_at = now()
             WHERE id = $1 AND status <> 'completed'
             RETURNING *`,
            [challenge.id]
          );
          if (updatedChallenge.rows[0]) {
            challenge = updatedChallenge.rows[0];
          }

          const updatedProg = await client.query<ProgressionRow>(
            `UPDATE user_progression
             SET current_streak = $1,
                 longest_streak = $2,
                 last_completed_date = $3::date,
                 routine_day = routine_day + 1,
                 updated_at = now()
             WHERE user_id = $4
             RETURNING *`,
            [newStreak, newLongest, challengeYmd, userId]
          );
          prog = updatedProg.rows[0];
        }

        await client.query("COMMIT");

        res.status(200).json({
          challenge: sanitizeChallengeForClient(challenge),
          streak: buildStreakSummary(prog, localToday),
        });
      } catch (err) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // Ignore rollback error
        }
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      next(err);
    }
  }
);

challengesRouter.get("/streak", async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.sub;
    const userRes = await pool.query<{ timezone: string }>(
      "SELECT timezone FROM users WHERE id = $1",
      [userId]
    );
    if (!userRes.rows[0]) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "User not found" },
      });
      return;
    }

    const progRes = await pool.query<ProgressionRow>(
      "SELECT * FROM user_progression WHERE user_id = $1",
      [userId]
    );
    if (!progRes.rows[0]) {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "User progression not found" },
      });
      return;
    }

    const localToday = getLocalDateString(userRes.rows[0].timezone);
    res.status(200).json(buildStreakSummary(progRes.rows[0], localToday));
  } catch (err) {
    next(err);
  }
});

challengesRouter.post("/streak/reset", async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.sub;
    const userRes = await pool.query<{ timezone: string }>(
      "SELECT timezone FROM users WHERE id = $1",
      [userId]
    );
    if (!userRes.rows[0]) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "User not found" },
      });
      return;
    }
    const localToday = getLocalDateString(userRes.rows[0].timezone);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const progRes = await client.query<ProgressionRow>(
        "SELECT * FROM user_progression WHERE user_id = $1 FOR UPDATE",
        [userId]
      );
      const prog = progRes.rows[0];
      if (!prog) {
        await client.query("ROLLBACK");
        res.status(404).json({
          error: { code: "NOT_FOUND", message: "User progression not found" },
        });
        return;
      }

      await client.query(
        `INSERT INTO streak_resets (user_id, previous_streak, previous_routine_day)
         VALUES ($1, $2, $3)`,
        [userId, prog.current_streak, prog.routine_day]
      );

      const updated = await client.query<ProgressionRow>(
        `UPDATE user_progression
         SET current_streak = 0,
             routine_day = 1,
             last_completed_date = NULL,
             routine_started_at = now(),
             updated_at = now()
         WHERE user_id = $1
         RETURNING *`,
        [userId]
      );

      await client.query("COMMIT");

      res.status(200).json({
        streak: buildStreakSummary(updated.rows[0], localToday),
      });
    } catch (err) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback error
      }
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

const historyQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(90).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});

challengesRouter.get("/history", async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = historyQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid pagination parameters",
          details: parsed.error.flatten(),
        },
      });
      return;
    }

    const userId = req.user!.sub;
    const { limit, offset } = parsed.data;

    const itemsRes = await pool.query<ChallengeRecord>(
      `SELECT id, challenge_date, routine_day, exercise_type, status, completed_at
       FROM daily_challenges
       WHERE user_id = $1
       ORDER BY challenge_date DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countRes = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM daily_challenges WHERE user_id = $1",
      [userId]
    );

    res.status(200).json({
      items: itemsRes.rows.map((r) => ({
        id: r.id,
        challengeDate: toYmdString(r.challenge_date),
        routineDay: r.routine_day,
        exerciseType: r.exercise_type,
        status: r.status,
        completedAt: r.completed_at,
      })),
      total: Number(countRes.rows[0]?.count ?? "0"),
    });
  } catch (err) {
    next(err);
  }
});
