"use client";

import Link from "next/link";
import { KeyRound, Save, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import { MindForgeLogo } from "@/components/MindForgeLogo";
import {
  apiFetch,
  type AIProvider,
  type AISettings,
  type UserProfile,
} from "@/lib/api";

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "Europe/London",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "UTC",
];

const DEFAULT_MODELS: Record<AIProvider, string> = {
  gemini: "gemini-2.0-flash",
  openrouter: "openrouter/free",
  nvidia: "meta/llama-3.1-8b-instruct",
  openai_compatible: "gpt-4o-mini",
};

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [ai, setAi] = useState<AISettings | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [aiMsg, setAiMsg] = useState("");
  const [aiErr, setAiErr] = useState("");
  const [savingAi, setSavingAi] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch<{ user: UserProfile }>("/api/auth/me"),
      apiFetch<AISettings>("/api/settings/ai"),
    ])
      .then(([me, aiRes]) => {
        setDisplayName(me.user.displayName);
        setTimezone(me.user.timezone);
        setAi(aiRes);
      })
      .catch((err) => {
        setProfileErr(
          err instanceof Error ? err.message : "Please sign in to view settings"
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setSavingProfile(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ displayName, timezone }),
      });
      setDisplayName(res.user.displayName);
      setTimezone(res.user.timezone);
      setProfileMsg("Profile and timezone saved.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveAI(e: React.FormEvent) {
    e.preventDefault();
    if (!ai) return;
    setAiMsg("");
    setAiErr("");
    setSavingAi(true);
    try {
      const res = await apiFetch<AISettings>("/api/settings/ai", {
        method: "PUT",
        body: JSON.stringify({
          enabled: ai.enabled,
          provider: ai.provider,
          model: ai.model,
          baseUrl: ai.provider === "openai_compatible" ? ai.baseUrl || null : null,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        }),
      });
      setAi(res);
      setApiKeyInput("");
      setAiMsg(
        res.enabled
          ? "AI-assisted settings saved. Classic Mode remains automatic fallback."
          : "Classic Mode (Rule-Based Selector) is active."
      );
    } catch (err) {
      setAiErr(err instanceof Error ? err.message : "Failed to save AI settings");
    } finally {
      setSavingAi(false);
    }
  }

  async function handleRemoveAIKey() {
    setAiMsg("");
    setAiErr("");
    setSavingAi(true);
    try {
      const res = await apiFetch<AISettings>("/api/settings/ai", {
        method: "DELETE",
      });
      setAi(res);
      setApiKeyInput("");
      setAiMsg("Stored API key removed. Switched back to Classic Mode.");
    } catch (err) {
      setAiErr(err instanceof Error ? err.message : "Failed to remove AI key");
    } finally {
      setSavingAi(false);
    }
  }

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

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <div>
          <span className="text-xs font-semibold tracking-[0.08em] text-[#A78BFA] uppercase">
            Preferences
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
            Account &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage your timezone and optional Bring-Your-Own-Key (BYOK) AI exercise
            selection.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[#94A3B8]">Loading settings...</p>
        ) : (
          <>
            {/* Profile & Timezone */}
            <section className="rounded-2xl border border-white/[0.08] bg-[#0E0F24]/85 p-6 backdrop-blur-xl">
              <h2 className="text-lg font-bold text-[#F8FAFC]">
                Profile &amp; Timezone
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Daily challenges and streaks reset at midnight in your selected IANA
                timezone.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#CBD5E1]">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2D3057] bg-[#08091A] px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-[#CBD5E1]">
                      IANA Timezone
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                          if (tz) setTimezone(tz);
                        } catch {
                          // ignore
                        }
                      }}
                      className="text-xs font-medium text-[#22D3EE] hover:underline"
                    >
                      Detect browser timezone
                    </button>
                  </div>
                  <input
                    type="text"
                    list="settings-tz-list"
                    required
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2D3057] bg-[#08091A] px-3 py-2 text-sm text-[#F8FAFC]"
                  />
                  <datalist id="settings-tz-list">
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz} value={tz} />
                    ))}
                  </datalist>
                </div>

                {profileErr && (
                  <p className="text-sm text-[#FDA4AF]">{profileErr}</p>
                )}
                {profileMsg && (
                  <p className="text-sm text-[#34D399]">{profileMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="mf-btn mf-btn-primary mf-btn-sm"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </form>
            </section>

            {/* Optional BYOK AI-Assisted Selection */}
            {ai && (
              <section className="rounded-2xl border border-[#3B3F76]/70 bg-[#0E0F24]/85 p-6 backdrop-blur-xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-[#F8FAFC]">
                      AI-Assisted Exercise Selection (Optional BYOK)
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#22D3EE]">
                    Classic Mode Default
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                  MindForge works 100% in Classic Mode with zero AI costs. Optionally
                  enable an LLM to recommend which exercise to pick next — all puzzle
                  generation and validation stay strictly deterministic in Python, and
                  any key/quota error falls back to Classic Mode automatically.
                </p>

                <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#0B0C1E]/90 px-4 py-3 text-xs text-[#CBD5E1]">
                  <p className="font-semibold text-[#F8FAFC]">
                    Need a free API key?
                  </p>
                  <p className="mt-1 text-[#94A3B8]">
                    Create a free-tier key from{" "}
                    <a
                      href="https://openrouter.ai/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#22D3EE] hover:underline"
                    >
                      OpenRouter
                    </a>{" "}
                    (use model <code>openrouter/free</code>),{" "}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#22D3EE] hover:underline"
                    >
                      Google AI Studio (Gemini)
                    </a>
                    ,{" "}
                    <a
                      href="https://build.nvidia.com"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#22D3EE] hover:underline"
                    >
                      NVIDIA NIM
                    </a>
                    , or{" "}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#22D3EE] hover:underline"
                    >
                      Groq
                    </a>{" "}
                    (via OpenAI-Compatible with{" "}
                    <code>https://api.groq.com/openai/v1</code>).
                  </p>
                </div>

                {!ai.encryptionConfigured && (
                  <div className="mt-4 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FDE68A]">
                    Server <code>AI_ENCRYPTION_KEY</code> is not set in this
                    environment, so saving API keys is disabled until configured.
                    Classic Mode works normally without it.
                  </div>
                )}

                <form onSubmit={handleSaveAI} className="mt-5 space-y-4">
                  <label className="flex cursor-pointer items-center gap-3 text-sm text-[#E2E8F0]">
                    <input
                      type="checkbox"
                      checked={ai.enabled}
                      onChange={(e) =>
                        setAi({ ...ai, enabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#6D4AFF]"
                    />
                    Enable AI-assisted exercise recommendations
                  </label>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-[#CBD5E1]">
                        Provider
                      </label>
                      <select
                        value={ai.provider}
                        onChange={(e) => {
                          const next = e.target.value as AIProvider;
                          setAi({
                            ...ai,
                            provider: next,
                            model: DEFAULT_MODELS[next],
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-[#2D3057] bg-[#08091A] px-3 py-2 text-sm text-[#F8FAFC]"
                      >
                        <option value="openrouter">OpenRouter (Free models)</option>
                        <option value="gemini">Google Gemini</option>
                        <option value="nvidia">NVIDIA NIM</option>
                        <option value="openai_compatible">OpenAI-Compatible</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#CBD5E1]">
                        Model
                      </label>
                      <input
                        type="text"
                        required
                        value={ai.model}
                        onChange={(e) => setAi({ ...ai, model: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#2D3057] bg-[#08091A] px-3 py-2 text-sm text-[#F8FAFC]"
                      />
                    </div>
                  </div>

                  {ai.provider === "openai_compatible" && (
                    <div>
                      <label className="block text-sm font-medium text-[#CBD5E1]">
                        HTTPS Base URL
                      </label>
                      <input
                        type="url"
                        placeholder="https://api.openai.com/v1"
                        value={ai.baseUrl || ""}
                        onChange={(e) =>
                          setAi({ ...ai, baseUrl: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#2D3057] bg-[#08091A] px-3 py-2 text-sm text-[#F8FAFC]"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-[#CBD5E1]">
                        <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        API Key (encrypted server-side)
                      </label>
                      {ai.hasApiKey && (
                        <span className="rounded-full border border-[#34D399]/35 bg-[#34D399]/10 px-2 py-0.5 text-[11px] font-semibold text-[#34D399]">
                          Key saved
                        </span>
                      )}
                    </div>
                    <input
                      type="password"
                      autoComplete="off"
                      placeholder={
                        ai.hasApiKey
                          ? "Leave blank to keep existing key"
                          : "Paste your provider API key"
                      }
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#2D3057] bg-[#08091A] px-3 py-2 text-sm text-[#F8FAFC]"
                    />
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      Keys are encrypted with AES-256-GCM before storage and are
                      never returned to your browser. Provider quotas and billing
                      apply to your own key.
                    </p>
                  </div>

                  {aiErr && <p className="text-sm text-[#FDA4AF]">{aiErr}</p>}
                  {aiMsg && <p className="text-sm text-[#34D399]">{aiMsg}</p>}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={savingAi}
                      className="mf-btn mf-btn-primary mf-btn-sm"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      {savingAi ? "Saving..." : "Save AI Settings"}
                    </button>

                    {ai.hasApiKey && (
                      <button
                        type="button"
                        onClick={handleRemoveAIKey}
                        disabled={savingAi}
                        className="mf-btn mf-btn-secondary mf-btn-sm text-[#FDA4AF]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove Key
                      </button>
                    )}
                  </div>
                </form>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
