import bcrypt from "bcryptjs";
import { Router, type Response } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { pool } from "../db/pool";
import {
  AUTH_COOKIE_NAME,
  type AuthenticatedRequest,
  requireAuth,
  signAuthToken,
} from "../middleware/auth";

export const authRouter = Router();

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  timezone: string;
  created_at: Date;
}

function formatUserProfile(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    timezone: user.timezone,
    createdAt: user.created_at,
  };
}

function isValidIanaTimeZone(tz: string): boolean {
  if (!tz || tz.trim() !== tz) {
    return false;
  }
  if (tz === "UTC") {
    return true;
  }
  try {
    if (typeof Intl.supportedValuesOf === "function") {
      return Intl.supportedValuesOf("timeZone").includes(tz);
    }
    const resolved = Intl.DateTimeFormat(undefined, { timeZone: tz }).resolvedOptions().timeZone;
    return resolved === tz;
  } catch {
    return false;
  }
}

function isPgUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  );
}

const registerSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(1).max(100),
  timezone: z.string().trim().min(1).max(64).refine(isValidIanaTimeZone, {
    message: "Invalid IANA timezone identifier",
  }),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
});

function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

authRouter.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid registration input",
          details: parsed.error.flatten(),
        },
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const existing = await client.query("SELECT id FROM users WHERE email = $1", [email]);
      if (existing.rowCount && existing.rowCount > 0) {
        await client.query("ROLLBACK");
        res.status(409).json({
          error: { code: "EMAIL_EXISTS", message: "An account with this email already exists" },
        });
        return;
      }

      const userRes = await client.query<UserRow>(
        `INSERT INTO users (email, password_hash, display_name, timezone)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, display_name, timezone, created_at`,
        [email, passwordHash, parsed.data.displayName, parsed.data.timezone]
      );

      const user = userRes.rows[0];
      await client.query("INSERT INTO user_progression (user_id) VALUES ($1)", [user.id]);
      await client.query("COMMIT");

      const token = signAuthToken({ sub: user.id, email: user.email });
      setAuthCookie(res, token);

      res.status(201).json({ user: formatUserProfile(user) });
    } catch (err) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure so original error is preserved
      }
      if (isPgUniqueViolation(err)) {
        res.status(409).json({
          error: { code: "EMAIL_EXISTS", message: "An account with this email already exists" },
        });
        return;
      }
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid login input",
          details: parsed.error.flatten(),
        },
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const userRes = await pool.query<UserRow & { password_hash: string }>(
      `SELECT id, email, password_hash, display_name, timezone, created_at
       FROM users WHERE email = $1`,
      [email]
    );

    const user = userRes.rows[0];
    if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
      res.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
      });
      return;
    }

    const token = signAuthToken({ sub: user.id, email: user.email });
    setAuthCookie(res, token);

    res.status(200).json({ user: formatUserProfile(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  res.status(200).json({ success: true });
});

authRouter.get("/me", requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userRes = await pool.query<UserRow>(
      `SELECT id, email, display_name, timezone, created_at
       FROM users WHERE id = $1`,
      [req.user!.sub]
    );

    const user = userRes.rows[0];
    if (!user) {
      res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "User not found" },
      });
      return;
    }

    res.status(200).json({ user: formatUserProfile(user) });
  } catch (err) {
    next(err);
  }
});
