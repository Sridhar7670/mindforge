"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Flame,
  History,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
} from "lucide-react";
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
  type ExerciseType,
  type HistoryItem,
  type HistoryResponse,
  type StreakSummary,
  type SudokuPayload,
  type TodayChallengeResponse,
  type UserProfile,
  type VisualMemoryPayload,
  type WeeklyChoices,
} from "@/lib/api";

interface AuthenticatedDashboardProps {
  user: UserProfile;
  logoutError: string;
  onLogout: () => void;
}

const GAME_COLLECTION: Array<{
  type: ExerciseType;
  title: string;
  desc: string;
  accent: string;
}> = [
  {
    type: "sudoku",
    title: "Sudoku",
    desc: "Paper-first 9×9 logical deduction with a unique solution.",
    accent: "text-[#22D3EE] border-[#22D3EE]/30 bg-[#22D3EE]/10",
  },
  {
    type: "visual_memory",
    title: "Spatial Memory",
    desc: "Observe a 3×3 icon & colour matrix, then recall positions.",
    accent: "text-[#A78BFA] border-[#8B5CF6]/35 bg-[#8B5CF6]/10",
  },
  {
    type: "color_memory",
    title: "Colour Reconstruction",
    desc: "Rebuild fixed colour patterns across stages 1→9 from scratch.",
    accent: "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10",
  },
];

export function AuthenticatedDashboard({
  user,
  logoutError,
  onLogout,
}: AuthenticatedDashboardProps) {
  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [streak, setStreak] = useState<StreakSummary | null>(null);
  const [weeklyChoices, setWeeklyChoices] = useState<WeeklyChoices | null>(null);
  const [lastCompleted, setLastCompleted] = useState<HistoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [completing, setCompleting] = useState(false);
  const [switching, setSwitching] = useState<ExerciseType | null>(null);
  const [resetting, setResetting] = useState(false);

  const loadToday = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [todayRes, historyRes] = await Promise.all([
        apiFetch<TodayChallengeResponse>("/api/challenges/today"),
        apiFetch<HistoryResponse>("/api/history?limit=5&offset=0").catch(() => ({
          items: [],
          total: 0,
        })),
      ]);
      setChallenge(todayRes.challenge);
      setStreak(todayRes.streak);
      setWeeklyChoices(todayRes.weeklyChoices ?? null);
      const prevDone =
        historyRes.items.find(
          (item) =>
            item.status === "completed" &&
            item.id !== todayRes.challenge.id
        ) ?? null;
      setLastCompleted(prevDone);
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
    setNotice("");
    setCompleting(true);
    try {
      const res = await apiFetch<TodayChallengeResponse>(
        `/api/challenges/${challenge.id}/complete`,
        { method: "POST" }
      );
      setChallenge(res.challenge);
      setStreak(res.streak);
      setNotice(
        `Day ${res.challenge.routineDay} complete! Come back tomorrow for Day ${res.challenge.routineDay + 1} — a fresh challenge awaits.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark complete");
    } finally {
      setCompleting(false);
    }
  }

  async function handleChooseExercise(exerciseType: ExerciseType) {
    if (!challenge || switching) return;
    setError("");
    setNotice("");
    setSwitching(exerciseType);
    try {
      const res = await apiFetch<TodayChallengeResponse>(
        "/api/challenges/today/choose",
        {
          method: "POST",
          body: JSON.stringify({ exerciseType }),
        }
      );
      setChallenge(res.challenge);
      setStreak(res.streak);
      setWeeklyChoices(res.weeklyChoices ?? null);
      const rem = res.weeklyChoices?.remaining ?? 0;
      setNotice(
        `Switched today's challenge to ${formatExerciseLabel(exerciseType)}. You have ${rem} custom choice${rem === 1 ? "" : "s"} left this week (resets every Monday).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to switch exercise"
      );
    } finally {
      setSwitching(null);
    }
  }

  async function handleResetStreak() {
    if (resetting) return;
    setError("");
    setNotice("");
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
  const currentDay = challenge?.routineDay ?? streak?.routineDay ?? 1;
  const alreadyChoseToday = challenge?.selectionMode === "user_choice";
  const canSwitch =
    !isCompleted &&
    weeklyChoices !== null &&
    (weeklyChoices.remaining > 0 || alreadyChoseToday);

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
                    Day {currentDay}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">of 90</div>
                </div>
              </div>
            )}
          </div>

          {/* Journey & Tomorrow Teaser */}
          <div className="mt-5 flex flex-col justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs text-[#94A3B8] sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p>
                {lastCompleted ? (
                  <>
                    <span className="font-semibold text-[#34D399]">
                      Last session (Day {lastCompleted.routineDay}):
                    </span>{" "}
                    Solved {formatExerciseLabel(lastCompleted.exerciseType)}.
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-[#CBD5E1]">
                      Day 1 starts now:
                    </span>{" "}
                    Finish today&apos;s exercise to kick off your 90-day streak.
                  </>
                )}{" "}
                <span className="text-[#CBD5E1]">
                  Tomorrow (Day {currentDay + 1}) brings a fresh critical-thinking
                  challenge.
                </span>
              </p>
            </div>
            <Link
              href="/settings"
              className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#A78BFA] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Classic or AI mode in Settings →
            </Link>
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

        {/* Game Collection & Weekly Choice Budget */}
        {!loading && challenge && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0E0F24]/75 p-5 backdrop-blur-xl sm:p-6 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC]">
                  Your Critical-Thinking Collection
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Pick your own game up to 3 days a week; the other 4 days follow
                  our plan.
                </p>
              </div>
              {weeklyChoices && (
                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                    weeklyChoices.remaining > 0
                      ? "border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]"
                      : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FDE68A]"
                  }`}
                >
                  {weeklyChoices.remaining} of {weeklyChoices.limit} custom
                  choices left this week · resets Monday
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {GAME_COLLECTION.map((game) => {
                const isActive = challenge.exerciseType === game.type;
                return (
                  <div
                    key={game.type}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      isActive
                        ? "border-[#6D4AFF]/70 bg-[#151632]/90"
                        : "border-white/[0.08] bg-[#0B0C1E]/80"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${game.accent}`}
                        >
                          {game.title}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-semibold text-[#34D399]">
                            Active Today
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                        {game.desc}
                      </p>
                    </div>

                    {!isActive && !isCompleted && (
                      <button
                        type="button"
                        disabled={!canSwitch || switching !== null}
                        onClick={() => handleChooseExercise(game.type)}
                        className="mt-3 w-full rounded-lg border border-[#2D3057] bg-[#13142B] px-3 py-1.5 text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[#6D4AFF] hover:bg-[#1B1D3A] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {switching === game.type
                          ? "Switching..."
                          : canSwitch
                            ? "Choose for Today"
                            : "Follow plan until Monday"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {notice && (
          <div className="rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-4 py-3 text-sm text-[#CFFAFE] print:hidden">
            {notice}
          </div>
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
                    {challenge.selectionMode === "user_choice"
                      ? "Your Custom Choice"
                      : challenge.selectionMode === "agent"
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
