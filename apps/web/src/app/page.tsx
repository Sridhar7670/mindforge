"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, type UserProfile } from "@/lib/api";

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
    return <p className="text-slate-400">Loading MindForge...</p>;
  }

  if (!user) {
    return (
      <div className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/60 p-8">
        <h1 className="text-3xl font-bold tracking-tight">MindForge</h1>
        <p className="text-slate-300">
          Build a calm 90-day cognitive-training habit with daily Sudoku, spatial
          memory, and colour reconstruction exercises.
        </p>
        <div className="flex gap-4">
          <Link
            href="/register"
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500"
          >
            Create Account
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-700 px-4 py-2 font-medium text-slate-200 hover:bg-slate-800"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {user.displayName}</h1>
          <p className="text-sm text-slate-400">
            Timezone: <span className="text-slate-200">{user.timezone}</span>
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
        >
          Sign Out
        </button>
      </header>

      {logoutError && (
        <p className="text-sm text-rose-400">{logoutError}</p>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-6">
        <h2 className="text-lg font-semibold">Today&apos;s Daily Challenge</h2>
        <p className="mt-2 text-sm text-slate-400">
          Day 1 foundation is live. Exercise generation and streak tracking will
          connect here in Day 2.
        </p>
      </section>
    </div>
  );
}
