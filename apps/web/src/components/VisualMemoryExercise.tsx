"use client";

import { CheckCircle2, Eye, EyeOff, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { MemoryIcon } from "@/components/MemoryIcon";
import {
  apiFetch,
  type VerifyRecallResponse,
  type VisualMemoryPayload,
} from "@/lib/api";

interface VisualMemoryExerciseProps {
  challengeId: string;
  payload: VisualMemoryPayload;
  observationDurationSec: number;
  initialAnsweredIds: string[];
  completed: boolean;
  completing: boolean;
  onComplete: () => void;
}

export function VisualMemoryExercise({
  challengeId,
  payload,
  observationDurationSec,
  initialAnsweredIds,
  completed,
  completing,
  onComplete,
}: VisualMemoryExerciseProps) {
  const alreadyAllAnswered =
    completed ||
    (payload.questions.length > 0 &&
      initialAnsweredIds.length >= payload.questions.length);

  const [phase, setPhase] = useState<"observe" | "recall">(
    alreadyAllAnswered ? "recall" : "observe"
  );
  const [timeLeft, setTimeLeft] = useState<number>(observationDurationSec || 30);
  const [results, setResults] = useState<Record<string, VerifyRecallResponse>>({});
  const [answeredIds, setAnsweredIds] = useState<string[]>(initialAnsweredIds);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (phase !== "observe") return;
    if (timeLeft <= 0) {
      setPhase("recall");
      return;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, timeLeft]);

  async function handleSelectAnswer(questionId: string, answer: string) {
    if (submittingId || answeredIds.includes(questionId)) return;
    setError("");
    setSubmittingId(questionId);
    try {
      const res = await apiFetch<VerifyRecallResponse>(
        `/api/challenges/${challengeId}/verify-recall`,
        {
          method: "POST",
          body: JSON.stringify({ questionId, answer }),
        }
      );
      setResults((prev) => ({ ...prev, [questionId]: res }));
      setAnsweredIds((prev) =>
        prev.includes(questionId) ? prev : [...prev, questionId]
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify answer");
    } finally {
      setSubmittingId(null);
    }
  }

  const allAnswered =
    completed ||
    (payload.questions.length > 0 &&
      answeredIds.length >= payload.questions.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#C4B5FD] uppercase">
            {phase === "observe" ? "Observation Phase" : "Recall Phase"}
          </span>
          <p className="mt-2 text-sm text-[#94A3B8]">
            {phase === "observe"
              ? "Study each icon, its position, and the colour behind it before the board hides."
              : "Answer each recall question based on the board you observed."}
          </p>
        </div>

        {phase === "observe" && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-1.5 text-sm font-bold text-[#22D3EE]">
              <Eye className="h-4 w-4" aria-hidden="true" />
              {timeLeft}s
            </div>
            <button
              type="button"
              onClick={() => setPhase("recall")}
              className="mf-btn mf-btn-secondary mf-btn-sm"
            >
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              Ready — Hide Board
            </button>
          </div>
        )}
      </div>

      {/* 3x3 Grid */}
      <div className="flex justify-center">
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {payload.grid.map((cell) => {
            if (phase === "observe") {
              return (
                <div
                  key={cell.index}
                  className="flex h-24 w-24 flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/20 p-2 text-white shadow-lg sm:h-28 sm:w-28"
                  style={{ backgroundColor: cell.bgColorHex }}
                >
                  <MemoryIcon
                    iconKey={cell.iconKey}
                    label={cell.iconLabel}
                    className="h-8 w-8 drop-shadow-sm sm:h-9 sm:w-9"
                  />
                  <span className="max-w-full truncate text-[11px] font-semibold tracking-tight text-white/95">
                    {cell.iconLabel}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={cell.index}
                className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-dashed border-[#3B3F76] bg-[#0B0C1E] text-center text-[11px] font-medium text-[#64748B] sm:h-28 sm:w-28"
              >
                {cell.positionLabel}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recall Questions */}
      {phase === "recall" && (
        <div className="space-y-4">
          {error && (
            <div className="rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/10 px-4 py-3 text-sm text-[#FDA4AF]">
              {error}
            </div>
          )}

          {payload.questions.map((q, qIdx) => {
            const result = results[q.id];
            const wasAnsweredPreviously =
              !result && answeredIds.includes(q.id);

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-white/[0.08] bg-[#0B0C1E]/85 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#F8FAFC] sm:text-base">
                    <span className="mr-2 text-[#A78BFA]">Q{qIdx + 1}.</span>
                    {q.prompt}
                  </p>

                  {result && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        result.correct
                          ? "border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]"
                          : "border-[#F43F5E]/40 bg-[#F43F5E]/10 text-[#FDA4AF]"
                      }`}
                    >
                      {result.correct ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Correct
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Not quite
                        </>
                      )}
                    </span>
                  )}

                  {wasAnsweredPreviously && (
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-[#94A3B8]">
                      Answered
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {q.options.map((opt) => {
                    const isCorrectAnswer =
                      result?.correctAnswer === opt.value;
                    const disabled =
                      submittingId !== null || answeredIds.includes(q.id);

                    let stateClass =
                      "border-[#2D3057] bg-[#13142B] text-[#E2E8F0] hover:border-[#6D4AFF] hover:bg-[#1B1D3A]";
                    if (result) {
                      if (isCorrectAnswer) {
                        stateClass =
                          "border-[#34D399] bg-[#34D399]/15 text-[#34D399]";
                      } else {
                        stateClass =
                          "border-white/[0.06] bg-[#0F1024] text-[#64748B]";
                      }
                    } else if (wasAnsweredPreviously) {
                      stateClass =
                        "border-white/[0.06] bg-[#0F1024] text-[#64748B]";
                    }

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectAnswer(q.id, opt.value)}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${stateClass} disabled:cursor-default`}
                      >
                        {q.type === "icon" && opt.iconKey && (
                          <MemoryIcon
                            iconKey={opt.iconKey}
                            label={opt.label}
                            className="h-4 w-4 shrink-0"
                          />
                        )}
                        {q.type === "color" && opt.hex && (
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                            style={{ backgroundColor: opt.hex }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 pt-2">
        <span className="text-xs text-[#64748B]">
          {answeredIds.length} of {payload.questions.length} recall prompts
          answered
        </span>

        {completed ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#34D399]/40 bg-[#34D399]/10 px-4 py-2 text-sm font-semibold text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Completed for Today
          </div>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            disabled={!allAnswered || completing}
            className="mf-btn mf-btn-primary mf-btn-lg"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {completing ? "Saving..." : "Mark Daily Routine Complete"}
          </button>
        )}
      </div>
    </div>
  );
}
