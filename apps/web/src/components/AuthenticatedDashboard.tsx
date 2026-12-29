"use client";

import Link from "next/link";
import { CheckCircle2, Flame, History, RotateCcw, Settings, Trophy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ColorMemoryExercise } from "@/components/ColorMemoryExercise";
import { Footer } from "@/components/Footer";
import { MindForgeLogo } from "@/components/MindForgeLogo";
import { SudokuExercise } from "@/components/SudokuExercise";
import { VisualMemoryExercise } from "@/components/VisualMemoryExercise";
import {
  apiFetch,
  formatExerciseLabel,
  type ColorMemoryPayload,
  type DailyChallenge,
  type StreakSummary,
  type SudokuPayload,
  type TodayChallengeResponse,
  type UserProfile,
  type VisualMemoryPayload,
} from "@/lib/api";

interface AuthenticatedDashboardProps {
  user: UserProfile;
  logoutError: string;
  onLogout: () => void;
}

export function AuthenticatedDashboard({
  user,
  logoutError,
  onLogout,
}: AuthenticatedDashboardProps) {
  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [streak, setStreak] = useState<StreakSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completing, setCompleting] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadToday = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<TodayChallengeResponse>("/api/challenges/today");
      setChallenge(res.challenge);
      setStreak(res.streak);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load today's challenge"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  async function handleComplete() {
    if (!challenge || completing) return;
    setError("");
    setCompleting(true);
    try {
      const res = await apiFetch<TodayChallengeResponse>(
        `/api/challenges/${challenge.id}/complete`,
        { method: "POST" }
      );
      setChallenge(res.challenge);
      setStreak(res.streak);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark complete");
    } finally {
      setCompleting(false);
    }
  }

  async function handleResetStreak() {
    if (resetting) return;
    setError("");
    setResetting(true);
    try {
      await apiFetch<{ streak: StreakSummary }>("/api/streak/reset", {
        method: "POST",
      });
      await loadToday();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset streak");
    } finally {
      setResetting(false);
    }
  }

  const isCompleted = challenge?.status === "completed";

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/[0.07] bg-[#060612]/75 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <MindForgeLogo />
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="hidden rounded-full border border-white/10 bg-[#0E0F24] px-3 py-1 text-xs text-[#94A3B8] sm:inline-block">
              {user.timezone}
            </span>
            <Link href="/history" className="mf-btn mf-btn-tertiary">
              <History className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
            </Link>
            <Link href="/settings" className="mf-btn mf-btn-tertiary">
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
            <button
              onClick={onLogout}
              className="mf-btn mf-btn-secondary mf-btn-sm"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        {/* Welcome + Streak Strip */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0E0F24]/85 p-6 backdrop-blur-xl sm:p-8 print:hidden">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <span className="text-xs font-semibold tracking-[0.08em] text-[#22D3EE] uppercase">
                MindForge Sanctuary
              </span>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                Welcome, {user.displayName}
              </h1>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Daily routine synced to{" "}
                <span className="font-medium text-[#E2E8F0]">
                  {user.timezone}
                </span>
              </p>
            </div>

            {streak && (
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0C1E] px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-xl font-bold text-[#F59E0B]">
                    <Flame className="h-4 w-4" aria-hidden="true" />
                    {streak.currentStreak}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">Current</div>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0C1E] px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-xl font-bold text-[#A78BFA]">
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    {streak.longestStreak}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">Best</div>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0C1E] px-4 py-3 text-center">
                  <div className="text-xl font-bold text-[#22D3EE]">
                    Day {challenge?.routineDay ?? streak.routineDay}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">of 90</div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Lost Streak Prompt */}
        {streak?.isStreakLost && (
          <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-5 sm:flex-row sm:items-center print:hidden">
            <div>
              <h2 className="text-sm font-bold text-[#FDE68A]">
                You missed a day — ready for a fresh start?
              </h2>
              <p className="mt-1 text-xs text-[#FCD34D]/80">
                Your previous history is safely preserved. You can reset your
                routine cleanly back to Day 1 whenever you like.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetStreak}
              disabled={resetting}
              className="mf-btn mf-btn-secondary mf-btn-sm shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {resetting ? "Resetting..." : "Reset to Day 1"}
            </button>
          </section>
        )}

        {(logoutError || error) && (
          <div className="rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/10 px-4 py-3 text-sm text-[#FDA4AF] print:hidden">
            {logoutError || error}
          </div>
        )}

        {/* Active Daily Challenge */}
        <section className="rounded-2xl border border-[#3B3F76]/70 bg-[#0E0F24]/85 p-6 backdrop-blur-xl sm:p-8 print:border-none print:bg-white print:p-0">
          {loading ? (
            <div className="flex items-center gap-3 py-8 text-sm text-[#94A3B8]">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#22D3EE]" />
              Loading today&apos;s persisted challenge...
            </div>
          ) : !challenge ? (
            <div className="space-y-3 py-6 text-sm text-[#94A3B8]">
              <p>Could not load today&apos;s challenge right now.</p>
              <button
                type="button"
                onClick={loadToday}
                className="mf-btn mf-btn-secondary mf-btn-sm"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4 print:hidden">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-[#F8FAFC]">
                      Today&apos;s Challenge:{" "}
                      <span className="text-[#A78BFA]">
                        {formatExerciseLabel(challenge.exerciseType)}
                      </span>
                    </h2>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#34D399]/35 bg-[#34D399]/10 px-2.5 py-0.5 text-xs font-semibold text-[#34D399]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Done
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {challenge.challengeDate} · Day {challenge.routineDay} ·{" "}
                    {challenge.selectionMode === "agent"
                      ? "AI-Assisted"
                      : challenge.selectionMode === "fallback"
                        ? "Classic Mode (AI Fallback)"
                        : "Classic Mode (Rule-Based)"}
                  </p>
                </div>
              </div>

              {challenge.exerciseType === "sudoku" && (
                <SudokuExercise
                  payload={challenge.payload as SudokuPayload}
                  completed={isCompleted}
                  completing={completing}
                  onComplete={handleComplete}
                />
              )}

              {challenge.exerciseType === "visual_memory" && (
                <VisualMemoryExercise
                  challengeId={challenge.id}
                  payload={challenge.payload as VisualMemoryPayload}
                  observationDurationSec={challenge.observationDurationSec ?? 30}
                  initialAnsweredIds={challenge.sessionState.answeredIds ?? []}
                  completed={isCompleted}
                  completing={completing}
                  onComplete={handleComplete}
                />
              )}

              {challenge.exerciseType === "color_memory" && (
                <ColorMemoryExercise
                  challengeId={challenge.id}
                  payload={challenge.payload as ColorMemoryPayload}
                  observationDurationSec={challenge.observationDurationSec ?? 60}
                  initialStage={challenge.sessionState.currentStage ?? 1}
                  initialSessionComplete={Boolean(
                    challenge.sessionState.sessionComplete
                  )}
                  completed={isCompleted}
                  completing={completing}
                  onComplete={handleComplete}
                />
              )}
            </div>
          )}
        </section>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
