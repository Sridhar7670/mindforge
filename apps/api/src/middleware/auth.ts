import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export const AUTH_COOKIE_NAME = "mf_token";

export interface AuthPayload {
  sub: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  if (!token) {
    res.status(401).json({
      error: { code: "UNAUTHENTICATED", message: "Authentication required" },
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.sub !== "string" ||
      !decoded.sub ||
      typeof decoded.email !== "string" ||
      !decoded.email
    ) {
      res.status(401).json({
        error: { code: "INVALID_TOKEN", message: "Invalid or expired session" },
      });
      return;
    }
    req.user = { sub: decoded.sub, email: decoded.email };
    next();
  } catch {
    res.status(401).json({
      error: { code: "INVALID_TOKEN", message: "Invalid or expired session" },
    });
  }
}

/**
 * CSRF defense for cookie-authenticated state-changing requests:
 * verifies Origin (or Referer when Origin is absent) matches WEB_ORIGIN.
 */
export function csrfOriginCheck(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin !== undefined) {
    if (origin !== env.WEB_ORIGIN) {
      res.status(403).json({
        error: { code: "CSRF_FORBIDDEN", message: "Invalid request origin" },
      });
      return;
    }
    next();
    return;
  }

  const referer = req.headers.referer;
  if (referer !== undefined) {
    try {
      if (new URL(referer).origin === env.WEB_ORIGIN) {
        next();
        return;
      }
    } catch {
      // Malformed Referer header falls through to 403
    }
    res.status(403).json({
      error: { code: "CSRF_FORBIDDEN", message: "Invalid request referer" },
    });
    return;
  }

  if (env.NODE_ENV === "production" && req.cookies?.[AUTH_COOKIE_NAME]) {
    res.status(403).json({
      error: { code: "CSRF_FORBIDDEN", message: "Missing request origin" },
    });
    return;
  }

  next();
}
