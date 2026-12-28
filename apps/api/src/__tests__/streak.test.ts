import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildStreakSummary, calculateNextStreak } from "../services/streak";

describe("buildStreakSummary", () => {
  it("handles a brand-new user with no completions", () => {
    const summary = buildStreakSummary(
      {
        routine_day: 1,
        current_streak: 0,
        longest_streak: 0,
        last_completed_date: null,
      },
      "2026-12-27"
    );

    assert.deepEqual(summary, {
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
      isStreakLost: false,
      routineDay: 1,
    });
  });

  it("keeps streak active when last completed yesterday or today", () => {
    const yesterday = buildStreakSummary(
      {
        routine_day: 5,
        current_streak: 4,
        longest_streak: 7,
        last_completed_date: "2026-12-26",
      },
      "2026-12-27"
    );
    assert.equal(yesterday.currentStreak, 4);
    assert.equal(yesterday.isStreakLost, false);

    const today = buildStreakSummary(
      {
        routine_day: 6,
        current_streak: 5,
        longest_streak: 7,
        last_completed_date: new Date(2026, 11, 27),
      },
      "2026-12-27"
    );
    assert.equal(today.currentStreak, 5);
    assert.equal(today.lastCompletedDate, "2026-12-27");
    assert.equal(today.isStreakLost, false);
  });

  it("marks streak as lost when more than one calendar day was missed", () => {
    const lost = buildStreakSummary(
      {
        routine_day: 5,
        current_streak: 4,
        longest_streak: 7,
        last_completed_date: "2026-12-25",
      },
      "2026-12-27"
    );

    assert.equal(lost.currentStreak, 0);
    assert.equal(lost.longestStreak, 7);
    assert.equal(lost.isStreakLost, true);
  });
});

describe("calculateNextStreak", () => {
  it("starts at 1 on first completion", () => {
    const next = calculateNextStreak(
      {
        routine_day: 1,
        current_streak: 0,
        longest_streak: 0,
        last_completed_date: null,
      },
      "2026-12-27"
    );
    assert.deepEqual(next, { newStreak: 1, newLongest: 1 });
  });

  it("increments streak on consecutive day and updates longest", () => {
    const next = calculateNextStreak(
      {
        routine_day: 4,
        current_streak: 3,
        longest_streak: 3,
        last_completed_date: "2026-12-26",
      },
      "2026-12-27"
    );
    assert.deepEqual(next, { newStreak: 4, newLongest: 4 });
  });

  it("resets streak to 1 after a missed day while preserving longest", () => {
    const next = calculateNextStreak(
      {
        routine_day: 4,
        current_streak: 3,
        longest_streak: 10,
        last_completed_date: "2026-12-24",
      },
      "2026-12-27"
    );
    assert.deepEqual(next, { newStreak: 1, newLongest: 10 });
  });
});
