"use client";

import { CheckCircle2, Printer } from "lucide-react";
import type { SudokuPayload } from "@/lib/api";

interface SudokuExerciseProps {
  payload: SudokuPayload;
  completed: boolean;
  completing: boolean;
  onComplete: () => void;
}

export function SudokuExercise({
  payload,
  completed,
  completing,
  onComplete,
}: SudokuExerciseProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#22D3EE] uppercase">
              {payload.difficulty}
            </span>
            <span className="text-xs text-[#94A3B8]">
              {payload.clueCount} clues · Unique solution verified
            </span>
          </div>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Paper-first edition: copy this grid onto paper and solve at your own
            calm pace without staring at a screen.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="mf-btn mf-btn-secondary mf-btn-sm print:hidden"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print Grid
        </button>
      </div>

      {/* Display-only 9x9 Sudoku Grid */}
      <div className="flex justify-center">
        <div
          className="grid grid-cols-9 overflow-hidden rounded-xl border-2 border-[#6D4AFF]/70 bg-[#08091A] shadow-[0_0_30px_rgba(109,74,255,0.12)] print:border-black print:bg-white print:shadow-none"
          role="table"
          aria-label="9 by 9 Sudoku puzzle grid"
        >
          {payload.grid.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              const borderRight =
                cIdx === 2 || cIdx === 5
                  ? "border-r-2 border-r-[#6D4AFF]/70 print:border-r-black"
                  : cIdx < 8
                    ? "border-r border-r-[#26294F] print:border-r-gray-300"
                    : "";
              const borderBottom =
                rIdx === 2 || rIdx === 5
                  ? "border-b-2 border-b-[#6D4AFF]/70 print:border-b-black"
                  : rIdx < 8
                    ? "border-b border-b-[#26294F] print:border-b-gray-300"
                    : "";
              const isGiven = cell !== 0;

              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  role="cell"
                  className={`flex h-9 w-9 items-center justify-center text-base font-semibold sm:h-11 sm:w-11 sm:text-lg ${borderRight} ${borderBottom} ${
                    isGiven
                      ? "bg-[#11132E]/70 text-[#F8FAFC] print:bg-gray-100 print:text-black"
                      : "text-transparent"
                  }`}
                >
                  {isGiven ? cell : "."}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Lighthearted paper-first note */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0B0C1E]/80 px-4 py-3 text-xs leading-relaxed text-[#94A3B8] print:hidden">
        No timer, no mistake counter, no scores, and no answer checking yet —
        <span className="text-[#C4B5FD]">
          {" "}
          our best brains are working on interactive checking!
        </span>{" "}
        When you finish solving on your end, mark today&apos;s routine complete
        below.
      </div>

      <div className="flex justify-end print:hidden">
        {completed ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#34D399]/40 bg-[#34D399]/10 px-4 py-2 text-sm font-semibold text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Completed for Today
          </div>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            disabled={completing}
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
