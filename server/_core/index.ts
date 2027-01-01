import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import { createServer } from "http";
import net from "net";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { sql } from "drizzle-orm";
import { registerOAuthRoutes } from "./oauth";
import { registerPgpAuthRoutes } from "./pgp-auth";
import { registerEmailAuthRoutes } from "./email-auth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic } from "./static";
import { log } from "./structured-log";
import { permissionsPolicyHeader, securityHeaders } from "./security-headers";
import { csrfOriginGuard } from "./csrf-origin";
import { canonicalHostRedirect, corsAllowlist } from "./canonical-origin";
import { beginShutdown, isShuttingDown, liveProbeBody, readyFailureBody, readySuccessBody, PROBE_CACHE_CONTROL } from "./health-probes";
import { mysqlRateLimitStore } from "./rate-limit-store";
import { publicRuntimeConfig } from "./runtime-config";
import { captureServerException, initServerSentry } from "./sentry";
import { auditRateLimits, EXPECTED_RATE_LIMITS, readinessReport, stagingEvent, validateStagingEnv } from "../../shared/staging-readiness";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => { server.close(() => resolve(true)); });
    server.on("error", () => resolve(false));
  });
}
async function findAvailablePort(startPort = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) return port;
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  store: mysqlRateLimitStore("global"),
  message: { error: "Too many requests.", code: "RATE_LIMITED" },
  skip: (req) => {
    if (req.path === "/api/health" || req.path === "/api/live" || req.path === "/api/ready" || req.path === "/healthz") return true;
    // SPA documents and static assets must stay reachable while browsing.
    if (req.method === "GET" && !req.path.startsWith("/api")) return true;
    return false;
  },
});
const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 30, standardHeaders: true, legacyHeaders: false, store: mysqlRateLimitStore("auth"), message: { error: "Too many auth attempts.", code: "RATE_LIMITED" } });
const uploadLimiter = rateLimit({ windowMs: 60*1000, max: 20, store: mysqlRateLimitStore("upload"), message: { error: "Upload rate limit exceeded.", code: "RATE_LIMITED" } });
const apiLimiter = rateLimit({ windowMs: 60*1000, max: 300, standardHeaders: true, legacyHeaders: false, store: mysqlRateLimitStore("api"), message: { error: "API rate limit exceeded.", code: "RATE_LIMITED" } });

function requestTimeout(ms: number) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const t = setTimeout(() => { if (!res.headersSent) res.status(503).json({ error: "Request timeout" }); }, ms);
    res.on("finish", () => clearTimeout(t));
    res.on("close", () => clearTimeout(t));
    next();
  };
}

async function requireAdmin(req: Request, res: Response): Promise<boolean> {
  try {
    const { sdk } = await import("./sdk");
    const sessionUser = await sdk.authenticateRequest(req as any);
    const { getUserByOpenId } = await import("../db");
    const user = await getUserByOpenId(sessionUser.openId);
    if (!user || user.role !== "admin") {
      res.status(403).json({ error: "Admin access required." });
      return false;
    }
    return true;
  } catch {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
}

async function startServer() {
  await initServerSentry();
  try {
    const { bootstrapFounderPgpAdmin } = await import("../founder-admin-bootstrap");
    await bootstrapFounderPgpAdmin();
  } catch {
    // Founder bootstrap must never block process start when the database is unavailable.
  }
  if (process.env.NODE_ENV === "production") {
    const secret = process.env.JWT_SECRET ?? "";
    if (secret.length < 48) {
      log("error", "JWT_SECRET must contain at least 48 characters in production");
      process.exit(1);
    }
  }

  const app = express();
  if (process.env.TRUST_PROXY === "1") {
    app.set("trust proxy", 1); // Enable only behind a known reverse proxy so clients cannot spoof rate-limit IPs.
  }
  const server = createServer(app);
  const { attachMessagingRealtime } = await import("../sprint95-realtime");
  attachMessagingRealtime(server);
  const isDev = process.env.NODE_ENV === "development";

  app.use(securityHeaders());
  app.use(permissionsPolicyHeader());
  app.use(canonicalHostRedirect);
  app.use(corsAllowlist);
  app.use(csrfOriginGuard);
  app.use(compression({ level: 6, threshold: 1024 }) as any);
  app.use(isDev ? morgan("dev") : morgan("combined", { skip: (req) => req.path === "/api/health" || req.path === "/api/live" || req.path === "/api/ready" || req.path === "/healthz" }));
  app.use(globalLimiter);
  app.use((req, res, next) => {
    const timeoutMs = req.path === "/api/upload" ? 120_000 : 30_000;
    return requestTimeout(timeoutMs)(req, res, next);
  });

  app.get("/api/live", (_req: Request, res: Response) => {
    res.set("Cache-Control", PROBE_CACHE_CONTROL);
    res.json(liveProbeBody());
  });

  app.get("/api/ready", async (_req: Request, res: Response) => {
    res.set("Cache-Control", PROBE_CACHE_CONTROL);
    if (isShuttingDown()) {
      res.status(503).json(readyFailureBody("degraded"));
      return;
    }
    try {
      const { getDb } = await import("../db");
      const db = await getDb();
      if (!db) {
        res.status(503).json(readyFailureBody("unavailable"));
        return;
      }
      await db.execute(sql`SELECT 1`);
      res.json(readySuccessBody());
    } catch {
      log("error", "ready.database_unavailable");
      res.status(503).json(readyFailureBody("degraded"));
    }
  });

  app.get("/api/runtime-config", (_req: Request, res: Response) => {
    res.set("Cache-Control", PROBE_CACHE_CONTROL);
    res.json(publicRuntimeConfig());
  });

  // Staging readiness: config checks by name/presence only, never secret
  // values. Passing never authorizes a deploy — Skyler approves hosting,
  // domain, budget and each staging deploy. See docs/TESTNET_STAGING_RUNBOOK.md
  app.get("/api/staging-readiness", (_req: Request, res: Response) => {
    res.set("Cache-Control", PROBE_CACHE_CONTROL);
    const checks = validateStagingEnv(process.env);
    const rateProblems = auditRateLimits(EXPECTED_RATE_LIMITS);
    checks.push({
      id: "rate-limits-configured",
      ok: rateProblems.length === 0,
      severity: "blocker",
      detail: rateProblems.length === 0 ? "global/auth/upload/api limiters within expected ceilings; health probes exempt" : rateProblems.join("; "),
    });
    const report = readinessReport(checks);
    log(report.blockers.length ? "warn" : "info", "staging.readiness_checked", stagingEvent("staging.readiness_checked", { status: report.status, blockers: report.blockers.length }));
    res.status(report.blockers.length ? 503 : 200).json(report);
  });

  app.get("/healthz", async (_req: Request, res: Response) => {
    res.set("Cache-Control", PROBE_CACHE_CONTROL);
    const checks: Record<string, { ok: boolean; detail?: string }> = {};
    checks.shutdown = { ok: !isShuttingDown(), detail: isShuttingDown() ? "draining" : "accepting" };
    try {
      const { getDb } = await import("../db");
      const db = await getDb();
      if (!db) {
        checks.database = { ok: false, detail: "unavailable" };
      } else {
        await db.execute(sql`SELECT 1`);
        checks.database = { ok: true };
        try {
          const [rows] = await db.execute(sql`SELECT COUNT(*) AS n FROM __drizzle_migrations`) as unknown as [Array<{ n: number }>];
          const applied = Number(Array.isArray(rows) ? rows[0]?.n : 0);
          checks.migrations = { ok: applied > 0, detail: `${applied} applied` };
        } catch {
          checks.migrations = { ok: false, detail: "migration table missing" };
        }
      }
    } catch {
      checks.database = { ok: false, detail: "degraded" };
    }
    checks.financialFeatures = {
      ok: process.env.ENABLE_FINANCIAL_FEATURES !== "true",
      detail: process.env.ENABLE_FINANCIAL_FEATURES === "true" ? "enabled" : "disabled",
    };
    const ok = Object.values(checks).every((check) => check.ok);
    res.status(ok ? 200 : 503).json({
      status: ok ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      checks,
    });
  });

  app.get("/api/health", async (_req: Request, res: Response) => {
    res.set("Cache-Control", PROBE_CACHE_CONTROL);
    if (isShuttingDown()) {
      res.status(503).json({
        status: "degraded",
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        environment: process.env.NODE_ENV || "production",
        draining: true,
      });
      return;
    }
    let dbStatus = "unknown"; let dbLatencyMs = 0;
    try {
      const { getDb } = await import("../db");
      const db = await getDb();
      if (db) { const t0 = Date.now(); await db.execute(sql`SELECT 1`); dbLatencyMs = Date.now() - t0; dbStatus = "healthy"; }
      else { dbStatus = "unavailable"; }
    } catch { dbStatus = "degraded"; }
    const mem = process.memoryUsage();
    res.json({
      status: dbStatus === "healthy" ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || "production",
      financialFeaturesEnabled: process.env.ENABLE_FINANCIAL_FEATURES === "true",
      pgpRegistrationEnabled: process.env.ENABLE_PGP_REGISTRATION === "true",
      objectStorageConfigured: (await import("./objectStorage")).isObjectStorageConfigured(),
      services: {
        database: { status: dbStatus, latencyMs: dbLatencyMs },
        server: { status: "healthy", memoryMB: Math.round(mem.heapUsed/1024/1024), rssMB: Math.round(mem.rss/1024/1024) },
        objectStorage: {
          configured: (await import("./objectStorage")).isObjectStorageConfigured(),
          backend: (await import("./objectStorage")).getObjectStorageBackend(),
        },
      },
      note: "Health check only. Does not certify production readiness or security."
    });
  });

  app.get("/api/cache-stats", async (req: Request, res: Response) => {
    if (!(await requireAdmin(req, res))) return;
    const { cacheStats, getSlowQueryLog } = await import("../query-cache");
    res.json({ cache: cacheStats(), slowQueries: getSlowQueryLog().slice(-20) });
  });

  app.get("/api/metrics", async (req: Request, res: Response) => {
    if (!(await requireAdmin(req, res))) return;
    const mem = process.memoryUsage(); const cpu = process.cpuUsage();
    res.json({
      uptime: process.uptime(),
      memory: { heapUsedMB: Math.round(mem.heapUsed/1024/1024), heapTotalMB: Math.round(mem.heapTotal/1024/1024), rssMB: Math.round(mem.rss/1024/1024) },
      cpu: { userMs: Math.round(cpu.user/1000), systemMs: Math.round(cpu.system/1000) },
      nodeVersion: process.version,
    });
  });

  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), async (req: Request, res: Response) => {
    const stripeSecret = process.env.STRIPE_SECRET_KEY || "";
    const testMode = stripeSecret.startsWith("sk_test_");
    if (stripeSecret.startsWith("sk_live_")) {
      res.status(503).json({ error: "Live Stripe keys are blocked. Super Shop webhooks accept TEST mode only." });
      return;
    }
    if (process.env.ENABLE_FINANCIAL_FEATURES !== "true" && !testMode) {
      res.status(503).json({ error: "Payment webhooks are disabled in this preview." });
      return;
    }
    const sig = req.headers["stripe-signature"] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) { res.status(400).json({ error: "Webhook secret not configured" }); return; }
    try {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(stripeSecret);
      const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      if (event.id.startsWith("evt_test_")) { log("info", "stripe.webhook.test_event", { eventId: event.id }); res.json({ verified: true }); return; }
      log("info", "stripe.webhook.received", { type: event.type, eventId: event.id });
      const { handleShopStripeEvent, stripeWebhookAlreadyProcessed } = await import("../shop-checkout-store");
      if (await stripeWebhookAlreadyProcessed(event.id)) {
        res.json({ received: true, duplicate: true });
        return;
      }
      const session = event.type === "checkout.session.completed" ? event.data.object as any : null;
      if (session?.metadata?.kind === "shop" || session?.metadata?.kind === "dropship" || session?.metadata?.kind === "originals" || session?.metadata?.kind === "bundle") {
        await handleShopStripeEvent(event as any);
        if (session?.metadata?.kind === "originals") {
          const { fulfillOriginalsSession } = await import("../sprint101-store");
          await fulfillOriginalsSession(session);
        }
      } else if (session?.metadata?.kind === "sky-plus" || event.type.startsWith("customer.subscription.")) {
        const { applySkyPlusStripeEvent } = await import("../sky-plus-store");
        await applySkyPlusStripeEvent(event as any);
        const { rememberStripeWebhookEvent } = await import("../shop-checkout-store");
        await rememberStripeWebhookEvent(event.id, event.type);
      } else {
        if (event.type === "checkout.session.completed") {
          const { handleCheckoutSessionCompleted } = await import("../stripe-skycoin");
          await handleCheckoutSessionCompleted(session);
          const { fulfillOriginalsSession } = await import("../sprint101-store");
          await fulfillOriginalsSession(session);
        }
        const { rememberStripeWebhookEvent } = await import("../shop-checkout-store");
        await rememberStripeWebhookEvent(event.id, event.type);
      }
      res.json({ received: true });
    } catch (err: any) {
      log("error", "stripe.webhook.failed", { message: err?.message || "unknown" });
      res.status(400).json({ error: "Webhook verification failed" });
    }
  });

  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));
  registerStorageProxy(app);
  app.get("/shop-media/*", async (req: Request, res: Response) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key || key.includes("..") || key.startsWith("/") || key.includes("\\") || key.includes("\0")) {
      res.status(400).send("Invalid media key");
      return;
    }
    try {
      const { readLocalMedia } = await import("../product-media");
      const body = await readLocalMedia(key);
      res.set("Cache-Control", "public, max-age=86400");
      res.set("Content-Type", key.endsWith(".webp") ? "image/webp" : "application/octet-stream");
      res.send(body);
    } catch {
      res.status(404).send("Media not found");
    }
  });
  app.get("/api/downloads", async (req: Request, res: Response) => {
    try {
      const { verifyDownloadClaims } = await import("@shared/download-signing");
      const { userOwnsOriginal } = await import("../sprint101-store");
      const { buildOriginalFile } = await import("../originals-files");
      const sku = String(req.query.sku || "");
      const file = String(req.query.file || "");
      const userId = Number(req.query.uid);
      const exp = Number(req.query.exp);
      const sig = String(req.query.sig || "");
      const verdict = verifyDownloadClaims({ sku, userId, file, exp }, sig);
      if (!verdict.ok) {
        res.status(verdict.reason === "expired" ? 410 : 403).json({ error: "Download link is invalid or expired." });
        return;
      }
      if (!(await userOwnsOriginal(userId, sku))) {
        res.status(403).json({ error: "This account does not own that Original." });
        return;
      }
      const built = await buildOriginalFile(sku, file);
      res.set("Content-Type", built.mime);
      res.set("Content-Disposition", `attachment; filename="${file.replace(/"/g, "")}"`);
      res.set("Cache-Control", "private, no-store");
      res.send(built.body);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Download failed" });
    }
  });
  app.use("/api/oauth", authLimiter);
  registerOAuthRoutes(app);
  app.use("/api/auth/pgp", authLimiter);
  registerPgpAuthRoutes(app);
  app.use("/api/auth/email", authLimiter);
  registerEmailAuthRoutes(app);
  app.use("/api/upload", uploadLimiter);
  app.post("/api/upload", async (req: Request, res: Response) => {
    const { handleUploadRequest } = await import("./upload-route");
    await handleUploadRequest(req, res);
  });

  app.post("/api/scheduled/sprint", apiLimiter, async (req: Request, res: Response) => {
    try {
      const { sdk } = await import("./sdk");
      const user = await sdk.authenticateRequest(req as any);
      if (!user.isCron) { res.status(403).json({ error: "Forbidden: cron only" }); return; }
      const { runAutonomousSprint } = await import("../sprint-engine");
      const result = await runAutonomousSprint();
      res.json({ success: true, sprintNumber: result.sprintNumber, totalLinesAdded: result.totalLinesAdded, languagesUsed: result.languagesUsed });
    } catch (err) {
      log("error", "sprint.scheduled.failed", { message: err instanceof Error ? err.message : "unknown" });
      res.status(500).json({ error: "Scheduled sprint failed" });
    }
  });

  app.get("/api/ai/status", apiLimiter, async (req: Request, res: Response) => {
    if (!(await requireAdmin(req, res))) return;
    const { resolveLlmConfig } = await import("./llm-config");
    const { getLlmRuntimeStats } = await import("./llm-stats");
    const status = getLlmRuntimeStats(resolveLlmConfig());
    res.set("Cache-Control", "no-store");
    res.json(status);
  });

  // ─── SSE: AI Code Generation Streaming ──────────────────────────────────────
  app.get("/api/ai/code-stream", apiLimiter, async (req: Request, res: Response) => {
    const { sdk } = await import("./sdk");
    let user: any;
    try { user = await sdk.authenticateRequest(req as any); } catch { res.status(401).json({ error: "Unauthorized" }); return; }
    const prompt = (req.query.prompt as string) || "";
    const model = (req.query.model as string) || "claude-sonnet-4-5";
    if (!prompt) { res.status(400).json({ error: "prompt required" }); return; }
    if (prompt.length > 8000) { res.status(400).json({ error: "prompt exceeds 8000 characters" }); return; }
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
    let finished = false;
    res.on("close", () => { finished = true; });
    const send = (event: string, data: unknown) => {
      if (!finished && !res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    try {
      const { invokeLLM } = await import("./llm");
      send("start", { model, timestamp: Date.now() });
      const response = await invokeLLM({
        model,
        messages: [
          { role: "system", content: "You are an expert TypeScript/React developer. Generate clean, production-ready code. Output only code with brief inline comments." },
          { role: "user", content: prompt },
        ],
      });
      const content = (response as any)?.choices?.[0]?.message?.content || "";
      // Stream in chunks of 80 chars to simulate streaming
      const chunkSize = 80;
      for (let i = 0; i < content.length; i += chunkSize) {
        if (finished) break;
        send("chunk", { text: content.slice(i, i + chunkSize) });
        await new Promise(r => setTimeout(r, 20));
      }
      send("done", { totalChars: content.length, model });
    } catch (err: any) {
      log("error", "ai.code_stream.failed", { message: err?.message || "unknown" });
      send("error", { message: "Generation failed" });
    } finally {
      if (!res.writableEnded) res.end();
    }
  });

  // ─── SSE: Live Notifications ──────────────────────────────────────────────────
  const notifClients = new Map<number, Response[]>();
  app.get("/api/notifications/stream", apiLimiter, async (req: Request, res: Response) => {
    const { sdk } = await import("./sdk");
    let user: any;
    try { user = await sdk.authenticateRequest(req as any); } catch { res.status(401).json({ error: "Unauthorized" }); return; }
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
    const userId = user.id as number;
    if (!notifClients.has(userId)) notifClients.set(userId, []);
    notifClients.get(userId)!.push(res);
    res.write(`event: connected\ndata: ${JSON.stringify({ userId, timestamp: Date.now() })}\n\n`);
    const heartbeat = setInterval(() => { if (!res.writableEnded) res.write(":heartbeat\n\n"); }, 30_000);
    res.on("close", () => {
      clearInterval(heartbeat);
      const clients = notifClients.get(userId) || [];
      notifClients.set(userId, clients.filter(c => c !== res));
    });
  });
  // Expose broadcaster for use by notification helpers
  (global as any).__notifBroadcast = (userId: number, event: string, data: unknown) => {
    const clients = notifClients.get(userId) || [];
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    clients.forEach(c => { if (!c.writableEnded) c.write(payload); });
  };

  const { registerDeveloperApiRoutes } = await import("../developer-api");
  registerDeveloperApiRoutes(app);

  app.use("/api/trpc", apiLimiter, createExpressMiddleware({
    router: appRouter,
    createContext,
    onError: ({ error, path }) => {
      if (error.code !== "UNAUTHORIZED" && error.code !== "NOT_FOUND") {
        log("error", "trpc.error", { path, message: error.message, code: error.code });
        captureServerException(error, { path, code: error.code });
      }
    },
  }));

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = status < 500 ? err.message : "Internal server error";
    if (status >= 500) {
      log("error", "server.error", { status, message: err?.message || "unknown" });
      captureServerException(err, { status });
    }
    if (!res.headersSent) res.status(status).json({ error: message });
  });

  app.use((_req: Request, res: Response, next: NextFunction) => {
    if (_req.path.startsWith("/api/")) res.status(404).json({ error: "API route not found" });
    else next();
  });

  if (isDev) {
    const { setupVite } = await import("./vite.ts");
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  let shutdownStarted = false;
  const shutdown = (signal: string) => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    beginShutdown();
    log("info", "server.shutdown", { signal });
    for (const clients of notifClients.values()) {
      for (const client of clients) {
        if (!client.writableEnded) client.end();
      }
    }
    notifClients.clear();
    if (typeof server.closeIdleConnections === "function") server.closeIdleConnections();
    server.close(() => { log("info", "server.closed"); process.exit(0); });
    setTimeout(() => {
      if (typeof server.closeAllConnections === "function") server.closeAllConnections();
      log("error", "server.forced_shutdown");
      process.exit(1);
    }, 20_000);
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("unhandledRejection", (reason) => {
    log("error", "server.unhandled_rejection", { reason: String(reason) });
    captureServerException(reason);
  });
  process.on("uncaughtException", (err) => {
    log("error", "server.uncaught_exception", { message: err.message });
    captureServerException(err);
    process.exit(1);
  });
  server.on("error", (err) => {
    log("error", "server.listen_failed", { message: err.message });
    process.exit(1);
  });

  if ((process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID) && process.env.TRUST_PROXY !== "1") {
    log("warn", "server.trust_proxy_unset", { hint: "Set TRUST_PROXY=1 behind the Railway proxy so secure cookies and client IPs stay accurate." });
  }

  const preferredPort = parseInt(process.env.PORT || "3000", 10);
  const armSkyPulse = () => {
    void import("../services/skyPulseScheduler").then(({ startSkyPulseScheduler }) => {
      startSkyPulseScheduler();
    }).catch((error) => {
      log("error", "skypulse.scheduler_boot_failed", { message: error instanceof Error ? error.message : String(error) });
    });
    void import("../meme-coin-scheduler").then(({ startMemeCoinScheduler }) => {
      startMemeCoinScheduler();
    }).catch((error) => {
      log("error", "meme_coin.scheduler_boot_failed", { message: error instanceof Error ? error.message : String(error) });
    });
  };
  if (process.env.NODE_ENV === "production") {
    server.listen(preferredPort, "0.0.0.0", () => {
      log("info", "server.started", { port: preferredPort, host: "0.0.0.0", env: "production" });
      log("info", "server.simulated_engines.disabled", { engines: ["free-will", "emergent-economy", "ai-persona-seed"] });
      armSkyPulse();
    });
    return;
  }
  const port = await findAvailablePort(preferredPort);
  if (port !== preferredPort) console.log(`[Server] Port ${preferredPort} busy, using ${port}`);
  server.listen(port, () => {
    log("info", "server.started", { port, env: process.env.NODE_ENV || "development" });
    log("info", "server.simulated_engines.disabled", { engines: ["free-will", "emergent-economy", "ai-persona-seed"] });
    armSkyPulse();
  });
}

startServer().catch(err => { log("error", "server.fatal_startup", { message: err?.message || String(err) }); process.exit(1); });
