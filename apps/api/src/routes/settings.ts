import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { pool } from "../db/pool";
import { type AuthenticatedRequest, requireAuth } from "../middleware/auth";
import { encryptSecret } from "../services/crypto";
import { isValidIanaTimeZone } from "../services/dates";

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(100).optional(),
    timezone: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .refine(isValidIanaTimeZone, { message: "Invalid IANA timezone identifier" })
      .optional(),
  })
  .refine((data) => data.displayName !== undefined || data.timezone !== undefined, {
    message: "Provide displayName or timezone to update",
  });

settingsRouter.patch("/profile", async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid profile update input",
          details: parsed.error.flatten(),
        },
      });
      return;
    }

    const userRes = await pool.query<{
      id: string;
      email: string;
      display_name: string;
      timezone: string;
      created_at: Date;
    }>(
      `UPDATE users
       SET display_name = COALESCE($1, display_name),
           timezone = COALESCE($2, timezone),
           updated_at = now()
       WHERE id = $3
       RETURNING id, email, display_name, timezone, created_at`,
      [parsed.data.displayName ?? null, parsed.data.timezone ?? null, req.user!.sub]
    );

    const user = userRes.rows[0];
    if (!user) {
      res.status(404).json({
        error: { code: "NOT_FOUND", message: "User not found" },
      });
      return;
    }

    res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        timezone: user.timezone,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

interface AISettingsRow {
  user_id: string;
  enabled: boolean;
  provider: "gemini" | "openrouter" | "nvidia" | "openai_compatible";
  model: string;
  base_url: string | null;
  api_key_encrypted: string | null;
}

function toPublicAISettings(row: AISettingsRow | undefined) {
  return {
    enabled: row?.enabled ?? false,
    provider: row?.provider ?? "gemini",
    model: row?.model ?? "gemini-2.0-flash",
    baseUrl: row?.base_url ?? null,
    hasApiKey: Boolean(row?.api_key_encrypted),
    encryptionConfigured: Boolean(env.AI_ENCRYPTION_KEY),
  };
}

settingsRouter.get("/settings/ai", async (req: AuthenticatedRequest, res, next) => {
  try {
    const result = await pool.query<AISettingsRow>(
      `SELECT user_id, enabled, provider, model, base_url, api_key_encrypted
       FROM user_ai_settings WHERE user_id = $1`,
      [req.user!.sub]
    );
    res.status(200).json(toPublicAISettings(result.rows[0]));
  } catch (err) {
    next(err);
  }
});

const updateAISettingsSchema = z.object({
  enabled: z.boolean(),
  provider: z.enum(["gemini", "openrouter", "nvidia", "openai_compatible"]),
  model: z.string().trim().min(1).max(120),
  baseUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith("https://"), { message: "baseUrl must use https://" })
    .nullable()
    .optional(),
  apiKey: z.string().trim().min(1).max(512).optional(),
  clearApiKey: z.boolean().optional(),
});

settingsRouter.put("/settings/ai", async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = updateAISettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid AI settings input",
          details: parsed.error.flatten(),
        },
      });
      return;
    }

    const { enabled, provider, model, baseUrl, apiKey, clearApiKey } = parsed.data;
    if (apiKey && !env.AI_ENCRYPTION_KEY) {
      res.status(503).json({
        error: {
          code: "ENCRYPTION_NOT_CONFIGURED",
          message:
            "Server AI_ENCRYPTION_KEY is not configured; cannot securely store API keys.",
        },
      });
      return;
    }

    const existingRes = await pool.query<AISettingsRow>(
      `SELECT user_id, enabled, provider, model, base_url, api_key_encrypted
       FROM user_ai_settings WHERE user_id = $1`,
      [req.user!.sub]
    );
    const existing = existingRes.rows[0];

    let nextEncryptedKey = existing?.api_key_encrypted ?? null;
    if (clearApiKey) {
      nextEncryptedKey = null;
    } else if (apiKey) {
      nextEncryptedKey = encryptSecret(apiKey, env.AI_ENCRYPTION_KEY!);
    }

    const saved = await pool.query<AISettingsRow>(
      `INSERT INTO user_ai_settings (user_id, enabled, provider, model, base_url, api_key_encrypted, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, now())
       ON CONFLICT (user_id) DO UPDATE SET
         enabled = EXCLUDED.enabled,
         provider = EXCLUDED.provider,
         model = EXCLUDED.model,
         base_url = EXCLUDED.base_url,
         api_key_encrypted = EXCLUDED.api_key_encrypted,
         updated_at = now()
       RETURNING user_id, enabled, provider, model, base_url, api_key_encrypted`,
      [req.user!.sub, enabled, provider, model, baseUrl ?? null, nextEncryptedKey]
    );

    res.status(200).json(toPublicAISettings(saved.rows[0]));
  } catch (err) {
    next(err);
  }
});

settingsRouter.delete("/settings/ai", async (req: AuthenticatedRequest, res, next) => {
  try {
    await pool.query("DELETE FROM user_ai_settings WHERE user_id = $1", [req.user!.sub]);
    res.status(200).json(toPublicAISettings(undefined));
  } catch (err) {
    next(err);
  }
});
