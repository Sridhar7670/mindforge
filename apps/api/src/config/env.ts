import { z } from "zod";

const DEV_JWT_SECRET = "dev_jwt_secret_change_me_at_least_32_characters_long";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    WEB_ORIGIN: z
      .string()
      .url()
      .default("http://localhost:3000")
      .transform((val) => new URL(val).origin),
    ENGINE_URL: z
      .string()
      .url()
      .default("http://engine:8000")
      .transform((val) => val.replace(/\/+$/, "")),
    INTERNAL_API_KEY: z.string().default("dev-internal-key"),
    AI_ENCRYPTION_KEY: z
      .string()
      .optional()
      .transform((val) => (val && val.trim().length > 0 ? val.trim() : undefined)),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production" && data.JWT_SECRET === DEV_JWT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["JWT_SECRET"],
        message: "JWT_SECRET must not use the default development secret in production",
      });
    }
  });

export const env = envSchema.parse(process.env);
