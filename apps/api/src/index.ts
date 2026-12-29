import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import pino from "pino";
import { env } from "./config/env";
import { runMigrations } from "./db/migrate";
import { pool } from "./db/pool";
import { seedMemoryIcons } from "./db/seed";
import { csrfOriginCheck } from "./middleware/auth";
import { authRouter } from "./routes/auth";
import { challengesRouter } from "./routes/challenges";
import { settingsRouter } from "./routes/settings";

const logger = pino({ level: env.NODE_ENV === "production" ? "info" : "debug" });
const app = express();

app.use(
  cors({
    origin: env.WEB_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(csrfOriginCheck);

app.use((req, res, next) => {
  const startMs = Date.now();
  res.on("finish", () => {
    logger.info({
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - startMs,
    });
  });
  next();
});

app.get("/api/health", async (_req, res) => {
  let dbStatus = "error";
  let engineStatus = "error";

  try {
    await pool.query("SELECT 1");
    dbStatus = "connected";
  } catch {
    dbStatus = "disconnected";
  }

  try {
    const resp = await fetch(`${env.ENGINE_URL}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    if (resp.ok) {
      engineStatus = "connected";
    }
  } catch {
    engineStatus = "disconnected";
  }

  const healthy = dbStatus === "connected" && engineStatus === "connected";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    database: dbStatus,
    engine: engineStatus,
  });
});

app.use("/api/auth", authRouter);
app.use("/api", challengesRouter);
app.use("/api", settingsRouter);

app.use((_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Route not found" },
  });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400 &&
    "body" in err
  ) {
    res.status(400).json({
      error: { code: "INVALID_JSON", message: "Malformed JSON request body" },
    });
    return;
  }

  logger.error({ err }, "Unhandled API error");
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
  });
});

async function start(): Promise<void> {
  await runMigrations();
  await seedMemoryIcons();
  const server = app.listen(env.API_PORT, () => {
    logger.info(`MindForge API listening on port ${env.API_PORT}`);
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down MindForge API");
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  logger.error({ err }, "Failed to start MindForge API");
  process.exit(1);
});
