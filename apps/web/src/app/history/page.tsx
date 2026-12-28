"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import { MindForgeLogo } from "@/components/MindForgeLogo";
import {
  apiFetch,
  formatExerciseLabel,
  type HistoryItem,
  type HistoryResponse,
} from "@/lib/api";

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<HistoryResponse>("/api/history?limit=60&offset=0")
      .then((res) => setItems(res.items))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load history")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/[0.07] bg-[#060612]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <MindForgeLogo />
          <Link href="/" className="mf-btn mf-btn-secondary mf-btn-sm">
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <span className="text-xs font-semibold tracking-[0.08em] text-[#A78BFA] uppercase">
            90-Day Log
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
            Exercise History
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            A simple chronological record of your daily sessions.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[#94A3B8]">Loading history...</p>
        ) : error ? (
          <div className="rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/10 px-4 py-3 text-sm text-[#FDA4AF]">
            {error}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0E0F24]/80 p-8 text-center text-sm text-[#94A3B8]">
            No daily challenges yet. Head back to the dashboard to start Day 1.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0E0F24]/85 backdrop-blur-xl">
            <ul className="divide-y divide-white/[0.06]">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm text-[#CBD5E1]">
                      {item.challengeDate}
                    </span>
                    <span className="rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                      Day {item.routineDay}
                    </span>
                    <span className="text-sm font-medium text-[#F8FAFC]">
                      {formatExerciseLabel(item.exerciseType)}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      item.status === "completed"
                        ? "border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]"
                        : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
                    }`}
                  >
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
