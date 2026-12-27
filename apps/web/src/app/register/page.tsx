"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Footer } from "@/components/Footer";
import { MindForgeLogo } from "@/components/MindForgeLogo";
import { apiFetch } from "@/lib/api";

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
];

function getPasswordStrength(pw: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
  color: string;
} {
  if (!pw) return { level: 0, label: "", color: "bg-transparent" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[0-9!@#$%^&*]/.test(pw)) score += 1;
  if (score <= 1) return { level: 1, label: "Weak (8+ chars required)", color: "bg-[#F43F5E]" };
  if (score === 2) return { level: 2, label: "Good", color: "bg-[#F59E0B]" };
  return { level: 3, label: "Strong", color: "bg-[#34D399]" };
}

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [timezoneOptions, setTimezoneOptions] = useState<string[]>(COMMON_TIMEZONES);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      if (typeof Intl.supportedValuesOf === "function") {
        const supported = Intl.supportedValuesOf("timeZone");
        if (supported.length > 0) {
          setTimezoneOptions(supported.includes("UTC") ? supported : ["UTC", ...supported]);
        }
      }
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) setTimezone(detected);
    } catch {
      // Keep default
    }
  }, []);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  function handleAutoDetectTimezone() {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) setTimezone(detected);
    } catch {
      // Keep current value
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          displayName: displayName.trim(),
          email: email.trim(),
          password,
          timezone: timezone.trim(),
        }),
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid w-full max-w-[1040px] overflow-hidden rounded-2xl border border-[#2A2C52] bg-[#090A1A]/85 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl lg:grid-cols-[40%_60%]">
        {/* Left Brand / Visual Panel */}
        <aside className="relative flex flex-col justify-between overflow-hidden border-b border-white/[0.07] bg-gradient-to-br from-[#121735] via-[#0E1028] to-[#0A0B1C] p-6 lg:border-r lg:border-b-0 lg:p-9">
          <div
            className="pointer-events-none absolute -right-12 -bottom-12 h-60 w-60 rounded-full bg-[#06B6D4]/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-3 lg:block">
            <MindForgeLogo size="sm" />
            <span className="inline-block rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-[#22D3EE] uppercase lg:mt-5">
              Begin Your 90 Days
            </span>
          </div>

          <div className="relative z-10 mt-6 hidden space-y-5 lg:block">
            <div>
              <h2 className="text-2xl leading-snug font-bold tracking-tight text-[#F8FAFC]">
                Train memory.{" "}
                <span className="text-[#A78BFA]">Sharpen logic.</span>
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                Timezone-synced daily drills in Sudoku, spatial memory, and
                colour reconstruction—crafted for 10 calm minutes a day.
              </p>
            </div>

            {/* Spatial Matrix Graphic Watermark */}
            <div className="inline-flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-[#0B0C1E]/80 p-3.5 backdrop-blur-md">
              <div className="text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                Daily Exercise Mix
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1].map((lit, i) => (
                  <span
                    key={i}
                    className={`h-4 w-4 rounded-[4px] ${
                      lit
                        ? i % 2 === 0
                          ? "bg-[#8B5CF6]"
                          : "bg-[#22D3EE]"
                        : "bg-[#1E2044]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-[#94A3B8]">
              Choose your timezone to schedule daily cognitive exercises
              accurately.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-[#CBD5E1]"
              >
                Full name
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
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <input
                  id="register-name"
                  name="displayName"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="e.g. Sridhar Reddy"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="min-h-[44px] w-full rounded-[10px] border border-[#8B5CF6]/25 bg-[#11122A] py-2.5 pr-3.5 pl-10 text-sm text-[#F8FAFC] placeholder-[#64748B] transition-all focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.3)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="register-email"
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
                  id="register-email"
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
                htmlFor="register-password"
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
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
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

              {password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex flex-1 gap-1.5">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          strength.level >= step ? strength.color : "bg-[#1E2044]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#94A3B8]">
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="register-timezone"
                  className="block text-xs font-semibold tracking-wide text-[#CBD5E1]"
                >
                  Timezone (IANA)
                </label>
                <button
                  type="button"
                  onClick={handleAutoDetectTimezone}
                  className="text-xs font-semibold text-[#22D3EE] transition-colors hover:text-[#67E8F9] focus:outline-none focus-visible:underline"
                >
                  Auto-detect
                </button>
              </div>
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
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                    <path d="M2 12h20" />
                  </svg>
                </span>
                <input
                  id="register-timezone"
                  name="timezone"
                  type="text"
                  list="tz-options"
                  required
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="min-h-[44px] w-full rounded-[10px] border border-[#8B5CF6]/25 bg-[#11122A] py-2.5 pr-3.5 pl-10 text-sm text-[#F8FAFC] placeholder-[#64748B] transition-all focus:border-[#8B5CF6] focus:shadow-[0_0_0_3px_rgba(139,92,246,0.3)] focus:outline-none"
                />
              </div>
              <datalist id="tz-options">
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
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
              {submitting ? "Creating..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#A78BFA] transition-colors hover:text-[#C4B5FD] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}
