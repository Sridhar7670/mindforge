"use client";

import { CheckCircle2, Eye, Lock, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import {
  apiFetch,
  type ColorMemoryPayload,
  type VerifyColorStageResponse,
} from "@/lib/api";

interface ColorMemoryExerciseProps {
  challengeId: string;
  payload: ColorMemoryPayload;
  observationDurationSec: number;
  initialStage: number;
  initialSessionComplete: boolean;
  completed: boolean;
  completing: boolean;
  onComplete: () => void;
}

export function ColorMemoryExercise({
  challengeId,
  payload,
  observationDurationSec,
  initialStage,
  initialSessionComplete,
  completed,
  completing,
  onComplete,
}: ColorMemoryExerciseProps) {
  const totalStages = payload.totalStages || 9;
  const [stage, setStage] = useState<number>(
    Math.min(Math.max(initialStage || 1, 1), totalStages)
  );
  const [sessionComplete, setSessionComplete] = useState<boolean>(
    completed || initialSessionComplete
  );
  const [phase, setPhase] = useState<"observe" | "reconstruct">(
    completed || initialSessionComplete ? "reconstruct" : "observe"
  );
  const [peeking, setPeeking] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(observationDurationSec || 60);

  const [placements, setPlacements] = useState<Record<number, string>>({});
  const [lockedPositions, setLockedPositions] = useState<number[]>([]);
  const [selectedColor, setSelectedColor] = useState<string | null>(
    payload.palette[0]?.hex ?? null
  );
  const [draggedColor, setDraggedColor] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (phase !== "observe" || sessionComplete) return;
    if (timeLeft <= 0) {
      setPhase("reconstruct");
      return;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, timeLeft, sessionComplete]);

  function placeColor(posIdx: number, colorHex: string) {
    if (phase !== "reconstruct" || peeking || sessionComplete) return;
    if (posIdx >= stage) return; // Only active target positions 0..stage-1
    if (lockedPositions.includes(posIdx)) return; // Correctly placed stay locked in active stage
    setPlacements((prev) => ({ ...prev, [posIdx]: colorHex }));
    setFeedback("");
  }

  function clearSlot(posIdx: number) {
    if (phase !== "reconstruct" || peeking || sessionComplete) return;
    if (lockedPositions.includes(posIdx)) return;
    setPlacements((prev) => {
      const next = { ...prev };
      delete next[posIdx];
      return next;
    });
  }

  function resetCurrentBoard() {
    setPlacements({});
    setLockedPositions([]);
    setFeedback("");
  }

  async function handleCheckStage() {
    setError("");
    setFeedback("");
    setChecking(true);
    try {
      const bodyPlacements = Object.entries(placements).map(
        ([idxStr, colorHex]) => ({
          positionIndex: Number(idxStr),
          colorHex,
        })
      );

      const res = await apiFetch<VerifyColorStageResponse>(
        `/api/challenges/${challengeId}/verify-color-stage`,
        {
          method: "POST",
          body: JSON.stringify({ stage, placements: bodyPlacements }),
        }
      );

      if (res.sessionComplete) {
        setLockedPositions(res.lockedPositions);
        setSessionComplete(true);
        setFeedback("All 9 stages reconstructed! You can mark today's routine complete.");
        return;
      }

      if (res.stageComplete && res.boardResetRequired) {
        // CRITICAL PRODUCT RULE: reset ALL colours off the board between stages
        setPlacements({});
        setLockedPositions([]);
        setStage(res.nextStage);
        setTimeLeft(observationDurationSec || 60);
        setPeeking(false);
        setPhase("observe");
        setFeedback(
          `Stage ${res.stage} complete! Board reset — observe and rebuild all ${res.nextStage} positions.`
        );
        return;
      }

      // Within active stage: lock correctly placed colours, keep others editable
      setLockedPositions(res.lockedPositions);
      const lockedCount = res.lockedPositions.length;
      setFeedback(
        lockedCount > 0
          ? `${lockedCount} of ${stage} position${stage > 1 ? "s" : ""} locked in. Adjust the remaining slot${stage - lockedCount > 1 ? "s" : ""} or click Peek.`
          : "None locked yet. Adjust your placements or click Peek to check the pattern."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to verify stage");
    } finally {
      setChecking(false);
    }
  }

  const showingPattern = phase === "observe" || peeking;
  const filledActiveCount = Array.from({ length: stage }).filter(
    (_, idx) => Boolean(placements[idx])
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#F59E0B] uppercase">
              Stage {stage} of {totalStages}
            </span>
            <span className="text-xs text-[#94A3B8]">
              {sessionComplete
                ? "All stages complete"
                : showingPattern
                  ? "Memorize the highlighted circles"
                  : `Drag or tap colours into the first ${stage} circle${stage > 1 ? "s" : ""}`}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Correct colours stay locked inside a stage. When a stage finishes,
            the entire board resets so you rebuild from scratch.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {phase === "observe" && !sessionComplete && (
            <>
              <div className="flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-1.5 text-sm font-bold text-[#22D3EE]">
                <Eye className="h-4 w-4" aria-hidden="true" />
                {timeLeft}s
              </div>
              <button
                type="button"
                onClick={() => setPhase("reconstruct")}
                className="mf-btn mf-btn-secondary mf-btn-sm"
              >
                Start Reconstructing
              </button>
            </>
          )}

          {phase === "reconstruct" && !sessionComplete && (
            <>
              <button
                type="button"
                onClick={() => setPeeking((prev) => !prev)}
                className="mf-btn mf-btn-secondary mf-btn-sm"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                {peeking ? "Continue" : "Peek"}
              </button>
              <button
                type="button"
                onClick={resetCurrentBoard}
                className="mf-btn mf-btn-tertiary"
                title="Clear unlocked slots"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-4 py-2.5 text-sm text-[#CFFAFE]">
          {feedback}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/10 px-4 py-2.5 text-sm text-[#FDA4AF]">
          {error}
        </div>
      )}

      {/* 3x3 Circular Grid */}
      <div className="flex justify-center py-2">
        <div className="grid grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: 9 }).map((_, idx) => {
            const isActiveTarget = idx < stage;
            const isLocked = lockedPositions.includes(idx);
            const targetColor = payload.pattern[idx];
            const displayColor = showingPattern
              ? isActiveTarget
                ? targetColor
                : undefined
              : placements[idx];

            return (
              <div
                key={idx}
                role="button"
                tabIndex={isActiveTarget && !showingPattern && !sessionComplete ? 0 : -1}
                aria-label={`Position ${idx + 1}${isLocked ? " (locked)" : ""}`}
                onDragOver={(e) => {
                  if (isActiveTarget && !showingPattern && !isLocked && !sessionComplete) {
                    e.preventDefault();
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const color =
                    e.dataTransfer.getData("text/plain") || draggedColor;
                  if (color) placeColor(idx, color);
                }}
                onClick={() => {
                  if (!isActiveTarget || showingPattern || isLocked || sessionComplete) {
                    return;
                  }
                  if (selectedColor) {
                    placeColor(idx, selectedColor);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  clearSlot(idx);
                }}
                className={`relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition-all sm:h-24 sm:w-24 ${
                  !isActiveTarget
                    ? "border-dashed border-white/[0.08] bg-[#0B0C1E]/50 opacity-40"
                    : isLocked
                      ? "border-[#34D399] shadow-[0_0_16px_rgba(52,211,153,0.4)]"
                      : displayColor
                        ? "border-white/50 shadow-lg"
                        : "cursor-pointer border-[#3B3F76] bg-[#0B0C1E] hover:border-[#8B5CF6]"
                }`}
                style={
                  displayColor ? { backgroundColor: displayColor } : undefined
                }
              >
                {!displayColor && (
                  <span className="text-xs font-semibold text-[#64748B]">
                    {idx + 1}
                  </span>
                )}
                {isLocked && !showingPattern && (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-[#34D399]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Colour Palette (9+ swatches) */}
      {!sessionComplete && (
        <div className="space-y-2.5">
          <p className="text-center text-xs font-medium text-[#94A3B8]">
            Palette — drag a colour onto a circle, or click a colour then click a
            circle
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {payload.palette.map((color) => {
              const isSelected = selectedColor === color.hex;
              return (
                <button
                  key={color.hex}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    setDraggedColor(color.hex);
                    setSelectedColor(color.hex);
                    e.dataTransfer.setData("text/plain", color.hex);
                  }}
                  onClick={() => setSelectedColor(color.hex)}
                  aria-label={color.name}
                  title={color.name}
                  className={`h-11 w-11 cursor-grab rounded-full border-2 transition-transform active:cursor-grabbing active:scale-95 ${
                    isSelected
                      ? "scale-110 border-white shadow-[0_0_16px_rgba(255,255,255,0.45)]"
                      : "border-white/20 hover:scale-105"
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <span className="text-xs text-[#64748B]">
          {sessionComplete
            ? "9 / 9 stages completed"
            : `${filledActiveCount} / ${stage} active positions filled`}
        </span>

        {completed ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#34D399]/40 bg-[#34D399]/10 px-4 py-2 text-sm font-semibold text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Completed for Today
          </div>
        ) : sessionComplete ? (
          <button
            type="button"
            onClick={onComplete}
            disabled={completing}
            className="mf-btn mf-btn-primary mf-btn-lg"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {completing ? "Saving..." : "Mark Daily Routine Complete"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCheckStage}
            disabled={
              phase !== "reconstruct" ||
              peeking ||
              checking ||
              filledActiveCount < stage
            }
            className="mf-btn mf-btn-primary mf-btn-lg"
          >
            {checking ? "Checking..." : `Check Stage ${stage}`}
          </button>
        )}
      </div>
    </div>
  );
}
