"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Footer } from "@/components/Footer";
import { MindForgeLogo } from "@/components/MindForgeLogo";
import { apiFetch } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid w-full max-w-[1040px] overflow-hidden rounded-2xl border border-[#2A2C52] bg-[#090A1A]/85 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl lg:grid-cols-[42%_58%]">
        {/* Left Brand / Sanctuary Panel */}
        <aside className="relative flex flex-col justify-between overflow-hidden border-b border-white/[0.07] bg-gradient-to-br from-[#161736] via-[#10112A] to-[#0B0C1E] p-6 lg:border-r lg:border-b-0 lg:p-9">
          {/* Subtle Aurora Orb & Neural Watermark */}
          <div
            className="pointer-events-none absolute -top-16 -left-16 h-64 w-64 rounded-full bg-[#6D28D9]/25 blur-3xl"
            aria-hidden="true"
          />
          <svg
            className="pointer-events-none absolute right-0 bottom-0 hidden h-64 w-64 opacity-25 lg:block"
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M30 190 L95 120 L155 150 L215 70"
              stroke="#A78BFA"
              strokeWidth="1.2"
            />
            <path
              d="M95 120 L120 45 L200 110"
              stroke="#22D3EE"
              strokeWidth="1"
            />
            <circle cx="95" cy="120" r="3.5" fill="#A78BFA" />
            <circle cx="155" cy="150" r="3" fill="#22D3EE" />
            <circle cx="215" cy="70" r="3.5" fill="#A78BFA" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3 lg:block">
            <MindForgeLogo size="sm" />
            <span className="inline-block rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-[#A78BFA] uppercase lg:mt-5">
              MindForge Sanctuary
            </span>
          </div>

          <div className="relative z-10 mt-6 hidden space-y-5 lg:block">
            <div>
              <h2 className="text-2xl leading-snug font-bold tracking-tight text-[#F8FAFC]">
                Welcome back to{" "}
                <span className="text-[#22D3EE]">your daily forge.</span>
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                Pick up your 90-day streak, spatial recall, and critical-thinking
                drills in a calm, distraction-free space.
              </p>
            </div>

            {/* Miniature 3-Day Streak Preview Badge */}
            <div className="inline-flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0B0C1E]/80 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center gap-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#22D3EE]/50 bg-[#22D3EE]/20 text-[11px] font-bold text-[#22D3EE]">
                  12
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#22D3EE]/50 bg-[#22D3EE]/20 text-[11px] font-bold text-[#22D3EE]">
                  13
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#A78BFA] bg-[#8B5CF6] text-[11px] font-bold text-white">
                  14
                </span>
              </div>
              <div className="text-xs">
                <div className="font-semibold text-[#F8FAFC]">
                  Daily Rhythm Active
                </div>
                <div className="text-[#64748B]">10 min · Timezone synced</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Sign in to MindForge
            </h1>
            <p className="mt-1.5 text-sm text-[#94A3B8]">
              Continue your 90-day cognitive training habit.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-[#CBD5E1]"
              >
                Email
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#64748B]"
                  aria-hidden="true"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[44px] w-full rounded-[10px] border border-[#8B5CF6]/25 bg-[#11122A] py-2.5 pr-3.5 pl-10 text-sm text-[#F8FAFC] placeholder-[#64748B] transition-all focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.3)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-[#CBD5E1]"
              >
                Password
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#64748B]"
                  aria-hidden="true"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[44px] w-full rounded-[10px] border border-[#8B5CF6]/25 bg-[#11122A] py-2.5 pr-11 pl-10 text-sm text-[#F8FAFC] placeholder-[#64748B] transition-all focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.3)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-1.5 flex min-w-[38px] items-center justify-center rounded-lg text-[#64748B] transition-colors hover:text-[#CBD5E1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  {showPassword ? (
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#F43F5E]/60 bg-[#F43F5E]/[0.12] px-3.5 py-2.5 text-sm text-[#FDA4AF]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mf-btn mf-btn-primary mf-btn-lg mt-2 w-full"
            >
              {submitting && (
                <svg
                  className="h-4 w-4 animate-spin text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
              )}
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            New here?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#A78BFA] transition-colors hover:text-[#C4B5FD] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}
