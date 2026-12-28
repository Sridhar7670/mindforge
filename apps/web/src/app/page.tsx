"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import { MindForgeLogo } from "@/components/MindForgeLogo";
import { apiFetch, type UserProfile } from "@/lib/api";

const SPATIAL_NODES = [
  false, true, false, true,
  false, false, true, false,
  true, false, false, false,
  false, true, false, true,
];

const COLOUR_SWATCHES = [
  { hex: "#F43F5E", label: "Rose" },
  { hex: "#8B5CF6", label: "Violet" },
  { hex: "#06B6D4", label: "Cyan" },
  { hex: "#F59E0B", label: "Amber" },
];

const HABIT_DAYS = [
  { day: 12, state: "done" },
  { day: 13, state: "done" },
  { day: 14, state: "active" },
  { day: 15, state: "upcoming" },
  { day: 16, state: "upcoming" },
  { day: 17, state: "upcoming" },
] as const;

const COGNITIVE_PILLARS = [
  {
    title: "Sudoku & Logic Forge",
    tag: "Analytical Deduction",
    accent: "text-[#22D3EE] border-[#22D3EE]/25 bg-[#22D3EE]/10",
    description:
      "Deterministic 9x9 logic grids that strengthen working memory, pattern elimination, and calm focus without gimmicks.",
  },
  {
    title: "Spatial Memory Matrix",
    tag: "Visual-Spatial Recall",
    accent: "text-[#A78BFA] border-[#8B5CF6]/30 bg-[#8B5CF6]/10",
    description:
      "Observe illuminated node patterns and reconstruct them from memory across progressively deeper spatial grids.",
  },
  {
    title: "Colour Reconstruction",
    tag: "Chromatic Sequencing",
    accent: "text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10",
    description:
      "Memorize multi-tile colour arrangements and rebuild each stage cleanly from scratch to sharpen visual encoding.",
  },
  {
    title: "Word & Critical Thinking",
    tag: "Semantic & Bias Drills",
    accent: "text-[#34D399] border-[#34D399]/30 bg-[#34D399]/10",
    description:
      "Push your brain out of autopilot with associative word recall and structured critical-reasoning prompts.",
  },
];

export default function HomePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    apiFetch<{ user: UserProfile }>("/api/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogout() {
    setLogoutError("");
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      setUser(null);
    } catch (err) {
      setLogoutError(err instanceof Error ? err.message : "Failed to sign out");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0E0F24]/80 px-6 py-4 backdrop-blur-xl">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#22D3EE]" />
          <p className="text-sm font-medium text-[#94A3B8]">
            Loading MindForge...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen">
        {/* Top Sticky Glass Navbar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#060612]/75 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
            <MindForgeLogo />

            <nav
              aria-label="Primary"
              className="hidden items-center gap-2 md:flex"
            >
              <a
                href="#daily-exercises"
                className="mf-btn mf-btn-tertiary"
              >
                Daily Exercises
              </a>
              <a
                href="#method"
                className="mf-btn mf-btn-tertiary"
              >
                The 90-Day Method
              </a>
              <a
                href="#science"
                className="mf-btn mf-btn-tertiary"
              >
                Cognitive Science
              </a>
            </nav>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <Link
                href="/login"
                className="mf-btn mf-btn-secondary mf-btn-sm"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="mf-btn mf-btn-primary mf-btn-sm"
              >
                Start 90 Days
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pt-10 pb-20 sm:px-6 lg:px-8 lg:pt-16">
          {/* Hero Section (2-Column Asymmetric Grid) */}
          <section className="grid items-center gap-12 lg:grid-cols-[52%_48%] lg:gap-10">
            {/* Left Column */}
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#6D28D9]/50 bg-[#1E1B4B]/80 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#22D3EE]" />
                <span className="text-[11px] font-semibold tracking-[0.08em] text-[#C4B5FD] uppercase">
                  Calm 90-Day Cognitive Habit
                </span>
              </div>

              <h1 className="text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-[#F8FAFC]">
                Forge a Sharper Mind,{" "}
                <span className="bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#22D3EE] bg-clip-text text-transparent">
                  10 Minutes a Day.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
                Build a calm 90-day cognitive-training habit with daily Sudoku,
                spatial memory, word memory, and colour reconstruction exercises
                that push your brain into a critical-thinking zone.
              </p>

              {/* CTA Group */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-4">
                <Link
                  href="/register"
                  className="mf-btn mf-btn-primary mf-btn-lg"
                >
                  Create Account
                  <svg
                    className="mf-btn-arrow"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/login"
                  className="mf-btn mf-btn-secondary mf-btn-lg"
                >
                  Sign In
                </Link>
              </div>

              {/* Trust / Metric Strip */}
              <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.08] bg-[#0E0F24]/80 px-4 py-3 backdrop-blur-xl">
                  <div className="text-lg font-bold text-[#22D3EE]">90 Days</div>
                  <div className="text-xs text-[#94A3B8]">
                    Structured Progression
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0E0F24]/80 px-4 py-3 backdrop-blur-xl">
                  <div className="text-lg font-bold text-[#A78BFA]">5+ Modes</div>
                  <div className="text-xs text-[#94A3B8]">
                    Memory &amp; Critical Logic
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0E0F24]/80 px-4 py-3 backdrop-blur-xl">
                  <div className="text-lg font-bold text-[#34D399]">
                    Daily 10m
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    Timezone Synced
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Bento Exercise Preview Collage */}
            <div className="relative">
              <div
                className="pointer-events-none absolute -inset-6 rounded-full bg-[#6D28D9]/20 blur-3xl"
                aria-hidden="true"
              />

              <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Card 1: Spatial Memory Matrix + Daily Sudoku */}
                <div className="rounded-2xl border border-[#3B3F76]/70 bg-[#0E0F24]/85 p-5 shadow-xl backdrop-blur-xl transition-colors hover:bg-[#151632]/90">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-[0.08em] text-[#CBD5E1] uppercase">
                      Spatial Matrix · Day 14
                    </span>
                    <span className="h-2 w-2 rounded-full bg-[#22D3EE]" />
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Memorize the illuminated nodes
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div className="grid grid-cols-4 gap-1.5">
                      {SPATIAL_NODES.map((active, idx) => (
                        <div
                          key={idx}
                          className={`h-6 w-6 rounded-[5px] transition-colors ${
                            active
                              ? idx % 3 === 0
                                ? "bg-[#22D3EE] shadow-[0_0_10px_rgba(34,211,238,0.45)]"
                                : "bg-[#8B5CF6] shadow-[0_0_10px_rgba(139,92,246,0.45)]"
                              : "bg-[#1E2044]"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Mini Daily Sudoku sub-panel */}
                    <div className="flex-1 rounded-xl border border-[#2A2D55] bg-[#0B0C1E] p-3">
                      <div className="text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                        Daily Sudoku
                      </div>
                      <div className="mt-1 text-sm font-bold text-[#F8FAFC]">
                        Medium · 4:20
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1E2044]">
                        <div className="h-full w-2/3 rounded-full bg-[#22D3EE]" />
                      </div>
                      <div className="mt-2 text-[11px] text-[#34D399]">
                        Streak safe today ✓
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2: Colour Reconstruction */}
                <div className="rounded-2xl border border-[#3B3F76]/70 bg-[#0E0F24]/85 p-5 shadow-xl backdrop-blur-xl transition-colors hover:bg-[#151632]/90">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tracking-[0.08em] text-[#CBD5E1] uppercase">
                      Colour Reconstruction
                    </span>
                    <span className="rounded-full bg-[#8B5CF6]/15 px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
                      Stage 2
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Rebuild the gradient sequence
                  </p>

                  <div className="mt-4 grid grid-cols-4 gap-2.5">
                    {COLOUR_SWATCHES.map((swatch) => (
                      <div
                        key={swatch.hex}
                        className="aspect-square rounded-[10px] border border-white/10 shadow-md"
                        style={{ backgroundColor: swatch.hex }}
                        title={swatch.label}
                      />
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#A78BFA]">
                    <span>Reconstruct from memory</span>
                    <span aria-hidden="true">→</span>
                  </div>
                </div>

                {/* Card 3: Word & Critical Thinking Micro-Chip + 90-Day Habit Strip */}
                <div className="rounded-2xl border border-[#3B3F76]/70 bg-[#0E0F24]/85 p-5 shadow-xl backdrop-blur-xl sm:col-span-2">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#F8FAFC]">
                          Your 90-Day Cognitive Rhythm
                        </span>
                        <span className="rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 text-[10px] font-semibold text-[#34D399]">
                          Word &amp; Bias Drill Ready
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        Timezone synced · Gentle daily cadence
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {HABIT_DAYS.map((item) => {
                        if (item.state === "done") {
                          return (
                            <div
                              key={item.day}
                              className="flex h-10 w-9 items-center justify-center rounded-lg border border-[#22D3EE] bg-[#22D3EE]/20 text-xs font-bold text-[#22D3EE]"
                            >
                              {item.day}
                            </div>
                          );
                        }
                        if (item.state === "active") {
                          return (
                            <div
                              key={item.day}
                              className="flex h-10 w-9 items-center justify-center rounded-lg border border-[#A78BFA] bg-[#8B5CF6] text-xs font-bold text-white shadow-[0_0_14px_rgba(139,92,246,0.5)]"
                            >
                              {item.day}
                            </div>
                          );
                        }
                        return (
                          <div
                            key={item.day}
                            className="flex h-10 w-9 items-center justify-center rounded-lg border border-[#2E3158] bg-[#1E2044] text-xs font-medium text-[#64748B]"
                          >
                            {item.day}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Below-the-Fold Feature Section: Cognitive Pillars */}
          <section id="daily-exercises" className="mt-24 scroll-mt-24">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold tracking-[0.08em] text-[#A78BFA] uppercase">
                Daily Cognitive Pillars
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
                Train Every Facet of Your Mind
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                Each daily session pairs deterministic logic with spatial and
                chromatic recall—designed for calm focus rather than noisy
                gamification.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {COGNITIVE_PILLARS.map((pillar) => (
                <article
                  key={pillar.title}
                  className="rounded-2xl border border-white/[0.08] bg-[#0E0F24]/80 p-6 backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-[#8B5CF6]/40 hover:bg-[#151632]/85"
                >
                  <span
                    className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${pillar.accent}`}
                  >
                    {pillar.tag}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#F8FAFC]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                    {pillar.description}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* 90-Day Rhythm Banner */}
          <section
            id="method"
            className="mt-20 scroll-mt-24 rounded-3xl border border-[#3B3F76]/70 bg-gradient-to-br from-[#121330]/90 via-[#0E0F24]/90 to-[#0B162C]/90 p-8 backdrop-blur-xl sm:p-10"
          >
            <div
              id="science"
              className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center"
            >
              <div className="max-w-2xl space-y-3">
                <span className="text-xs font-semibold tracking-[0.08em] text-[#22D3EE] uppercase">
                  The 90-Day Method
                </span>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
                  Daily 10-min ritual → Adaptive difficulty → Long-term clarity
                </h2>
                <p className="text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                  Synced to your local IANA timezone so your daily challenge
                  stays consistent all day. Miss a day? Reset cleanly to Day 1
                  without guilt and keep building durable mental stamina.
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="mf-btn mf-btn-primary mf-btn-lg"
                >
                  Create Free Account
                  <svg
                    className="mf-btn-arrow"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    );
  }

  // Authenticated User Dashboard View (preserves existing API & state)
  return (
    <div className="min-h-screen">
      <header className="border-b border-white/[0.07] bg-[#060612]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <MindForgeLogo />
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-white/10 bg-[#0E0F24] px-3 py-1 text-xs text-[#94A3B8] sm:inline-block">
              🌐 {user.timezone}
            </span>
            <button
              onClick={handleLogout}
              className="mf-btn mf-btn-secondary mf-btn-sm"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <section className="rounded-2xl border border-white/[0.08] bg-[#0E0F24]/85 p-6 backdrop-blur-xl sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="text-xs font-semibold tracking-[0.08em] text-[#22D3EE] uppercase">
                MindForge Sanctuary
              </span>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
                Welcome, {user.displayName}
              </h1>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Timezone:{" "}
                <span className="font-medium text-[#E2E8F0]">
                  {user.timezone}
                </span>
              </p>
            </div>
          </div>
        </section>

        {logoutError && (
          <div className="rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/10 px-4 py-3 text-sm text-[#FDA4AF]">
            {logoutError}
          </div>
        )}

        <section className="rounded-2xl border border-[#3B3F76]/70 bg-[#0E0F24]/80 p-6 backdrop-blur-xl sm:p-8">
          <h2 className="text-lg font-bold text-[#F8FAFC]">
            Today&apos;s Daily Challenge
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Day 1 foundation is live. Exercise generation and streak tracking
            will connect here in Day 2.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
