/**
 * Executable staging-readiness checks for Skycoin4444 testnet staging.
 *
 * Pure functions only: no deployment, no database connection, no secret
 * values are ever returned (names and booleans only), no money moves.
 * Staging is Sepolia + simulated credits. Production, payments, custody,
 * minting and mainnet stay gated on Skyler + legal + security review.
 */
import { REQUIRED_STAGING_SECRET_NAMES, SEPOLIA_CHAIN_ID } from "./testnet-staging";

export type EnvLike = Record<string, string | undefined>;

export type ReadinessCheck = {
  id: string;
  ok: boolean;
  severity: "blocker" | "warning";
  detail: string;
};

const DANGEROUS_FLAGS = [
  "ENABLE_FINANCIAL_FEATURES",
  "ENABLE_PAYMENTS",
  "ENABLE_CUSTODY",
  "ENABLE_MINTING",
  "ENABLE_MAINNET",
] as const;

function present(env: EnvLike, name: string): boolean {
  return typeof env[name] === "string" && env[name]!.trim().length > 0;
}

/** Validate staging env by name/presence only. Never echoes values. */
export function validateStagingEnv(env: EnvLike): ReadinessCheck[] {
  const checks: ReadinessCheck[] = [];
  const add = (id: string, ok: boolean, severity: ReadinessCheck["severity"], detail: string) =>
    checks.push({ id, ok, severity, detail });

  add("environment", env.SKY_ENVIRONMENT === "staging-testnet", "blocker",
    env.SKY_ENVIRONMENT === "staging-testnet" ? "SKY_ENVIRONMENT=staging-testnet" : "set SKY_ENVIRONMENT=staging-testnet");
  add("node-env", env.NODE_ENV === "production", "warning",
    env.NODE_ENV === "production" ? "NODE_ENV=production (staging build)" : "staging should run the production build (NODE_ENV=production)");
  const chainId = Number(env.CHAIN_ID ?? SEPOLIA_CHAIN_ID);
  add("chain-sepolia", chainId === SEPOLIA_CHAIN_ID, "blocker",
    chainId === SEPOLIA_CHAIN_ID ? `Sepolia (${SEPOLIA_CHAIN_ID})` : `CHAIN_ID must be Sepolia ${SEPOLIA_CHAIN_ID}, mainnet is gated`);
  for (const flag of DANGEROUS_FLAGS) {
    add(`flag-${flag.toLowerCase()}`, env[flag] !== "true", "blocker",
      env[flag] === "true" ? `${flag}=true is forbidden in testnet staging` : `${flag} disabled`);
  }
  for (const name of REQUIRED_STAGING_SECRET_NAMES) {
    add(`secret-${name.toLowerCase()}`, present(env, name), "blocker",
      present(env, name) ? `${name} present (value never shown)` : `${name} missing (set it in the host secret store, never in git)`);
  }
  add("jwt-length", (env.JWT_SECRET ?? "").length >= 48, "blocker",
    (env.JWT_SECRET ?? "").length >= 48 ? "JWT_SECRET length >= 48" : "JWT_SECRET must be at least 48 characters");
  add("testnet-label", env.PUBLIC_TESTNET_LABEL === "true", "blocker",
    env.PUBLIC_TESTNET_LABEL === "true" ? "TESTNET/SIMULATION label on" : "set PUBLIC_TESTNET_LABEL=true so nobody mistakes credits for money");
  // Wave1 persistence consistency (see docs/STAGING_WAVE1_PERSISTENCE.md)
  const drizzle = env.WAVE1_PERSISTENCE === "drizzle";
  add("wave1-persistence", !drizzle || (present(env, "DATABASE_URL") && env.WAVE1_MIGRATION_VERIFIED === "true"), "blocker",
    drizzle
      ? "drizzle mode requires DATABASE_URL + WAVE1_MIGRATION_VERIFIED=true after hand-applying drizzle/manual/0058 in staging"
      : "in-memory Wave1 persistence (honest demo mode; state resets on restart)");
  add("observability-sentry", present(env, "SENTRY_DSN") || present(env, "VITE_SENTRY_DSN"), "warning",
    present(env, "SENTRY_DSN") || present(env, "VITE_SENTRY_DSN") ? "Sentry DSN configured" : "no Sentry DSN: errors only in host logs");
  add("trust-proxy", env.TRUST_PROXY === "1" || env.TRUST_PROXY === undefined, "warning",
    env.TRUST_PROXY === "1" ? "TRUST_PROXY=1 (only correct behind a known reverse proxy)" : "set TRUST_PROXY=1 only behind a known reverse proxy, else leave unset");
  return checks;
}

export type OperationalEvidence = {
  databaseHealthy: boolean;
  migrationsApplied: number;
  wave1MigrationVerified: boolean;
  backupDrill: BackupDrillEvidence | null;
  securityHeadersOk: boolean;
  rateLimitsOk: boolean;
  structuredLogging: boolean;
  sentryConfigured: boolean;
};

export function operationalChecks(ev: OperationalEvidence, now = new Date()): ReadinessCheck[] {
  const checks: ReadinessCheck[] = [];
  const add = (id: string, ok: boolean, severity: ReadinessCheck["severity"], detail: string) =>
    checks.push({ id, ok, severity, detail });
  add("database", ev.databaseHealthy, "blocker", ev.databaseHealthy ? "database SELECT 1 healthy" : "database unavailable/degraded");
  add("migrations", ev.migrationsApplied > 0, "blocker", `${ev.migrationsApplied} migrations applied`);
  add("wave1-migration", ev.wave1MigrationVerified, "warning",
    ev.wave1MigrationVerified ? "manual Wave1 migration verified in staging" : "Wave1 stays in-memory until drizzle/manual/0058 is hand-applied + verified in staging");
  const drill = validateBackupDrill(ev.backupDrill, now);
  add("backup-restore-drill", drill.length === 0, "blocker",
    drill.length === 0 ? "backup restore drill evidence fresh and verified" : drill.join("; "));
  add("security-headers", ev.securityHeadersOk, "blocker", ev.securityHeadersOk ? "security header audit passes" : "security header audit failing (see auditSecurityHeaders)");
  add("rate-limits", ev.rateLimitsOk, "blocker", ev.rateLimitsOk ? "rate limit audit passes" : "rate limit audit failing (see auditRateLimits)");
  add("structured-logging", ev.structuredLogging, "warning", ev.structuredLogging ? "JSON structured logs with secret redaction" : "enable structured logging");
  add("sentry", ev.sentryConfigured, "warning", ev.sentryConfigured ? "Sentry configured" : "Sentry not configured");
  return checks;
}

export function readinessReport(checks: ReadinessCheck[], now = new Date()) {
  const blockers = checks.filter((c) => !c.ok && c.severity === "blocker");
  const warnings = checks.filter((c) => !c.ok && c.severity === "warning");
  return {
    status: blockers.length === 0 ? ("ready_for_skyler_deploy_decision" as const) : ("not_ready" as const),
    timestamp: now.toISOString(),
    blockers: blockers.map((c) => `${c.id}: ${c.detail}`),
    warnings: warnings.map((c) => `${c.id}: ${c.detail}`),
    checks,
    honestStatus:
      "Checks only. Nothing is deployed by this report, and passing never authorizes production, payments, custody, minting or mainnet. Skyler approves hosting, domain, budget and each staging deploy.",
  };
}

/** Audit response headers (lowercase keys). Returns problems. */
export function auditSecurityHeaders(headers: Record<string, string | undefined>): string[] {
  const problems: string[] = [];
  const csp = headers["content-security-policy"] ?? "";
  if (!csp) problems.push("missing Content-Security-Policy");
  if (csp.includes("'unsafe-eval'") && !csp.includes("'wasm-unsafe-eval'")) problems.push("CSP allows unsafe-eval");
  if (csp && !csp.includes("frame-ancestors")) problems.push("CSP missing frame-ancestors");
  if (csp && !csp.includes("object-src")) problems.push("CSP missing object-src");
  // Known review finding: connect-src https:/wss: is broad; tighten to named origins before production.
  if (/connect-src[^;]*\bhttps:(?![\w./-])/.test(csp) || /connect-src[^;]*\bwss:(?![\w./-])/.test(csp)) {
    problems.push("CSP connect-src allows any https:/wss: origin — tighten to named origins before production (warning-level for testnet staging)");
  }
  if (!(headers["strict-transport-security"] ?? "").includes("max-age=")) problems.push("missing Strict-Transport-Security (HTTPS staging)");
  if ((headers["x-content-type-options"] ?? "").toLowerCase() !== "nosniff") problems.push("missing X-Content-Type-Options: nosniff");
  if (!headers["referrer-policy"]) problems.push("missing Referrer-Policy");
  if (!headers["permissions-policy"]) problems.push("missing Permissions-Policy");
  return problems;
}

export type RateLimitConfig = { name: string; windowMs: number; max: number; standardHeaders: boolean };

export const EXPECTED_RATE_LIMITS: RateLimitConfig[] = [
  { name: "global", windowMs: 15 * 60 * 1000, max: 1000, standardHeaders: true },
  { name: "auth", windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true },
  { name: "upload", windowMs: 60 * 1000, max: 20, standardHeaders: false },
  { name: "api", windowMs: 60 * 1000, max: 300, standardHeaders: true },
];

/** Health probes must stay exempt or orchestrators will kill a healthy app. */
export const RATE_LIMIT_EXEMPT_PATHS = ["/api/health", "/api/live", "/api/ready", "/healthz"] as const;

export function auditRateLimits(configs: RateLimitConfig[]): string[] {
  const problems: string[] = [];
  for (const expected of EXPECTED_RATE_LIMITS) {
    const found = configs.find((c) => c.name === expected.name);
    if (!found) { problems.push(`missing ${expected.name} rate limiter`); continue; }
    if (found.max > expected.max) problems.push(`${expected.name} limiter max ${found.max} exceeds expected ${expected.max}`);
    if (found.windowMs <= 0) problems.push(`${expected.name} limiter windowMs must be positive`);
  }
  const auth = configs.find((c) => c.name === "auth");
  if (auth && auth.max > 30) problems.push("auth limiter too permissive for credential stuffing");
  return problems;
}

export type BackupDrillEvidence = {
  completedAt: string; // ISO timestamp
  restoredToScratch: boolean;
  rowCountsVerified: boolean;
  checksumVerified: boolean;
  encrypted: boolean;
};

/** Simulation-safe: validates drill *evidence*, never touches a database. */
export function validateBackupDrill(ev: BackupDrillEvidence | null, now = new Date(), maxAgeDays = 30): string[] {
  if (!ev) return ["no backup/restore drill evidence (run pnpm db:backup-drill against staging, never production)"];
  const problems: string[] = [];
  const ageMs = now.getTime() - Date.parse(ev.completedAt);
  if (Number.isNaN(ageMs)) problems.push("drill completedAt is not a valid timestamp");
  else if (ageMs > maxAgeDays * 24 * 60 * 60 * 1000) problems.push(`drill evidence older than ${maxAgeDays} days`);
  if (!ev.restoredToScratch) problems.push("backup was not restored to a scratch database");
  if (!ev.rowCountsVerified) problems.push("restored row counts not verified");
  if (!ev.checksumVerified) problems.push("backup checksum not verified");
  if (!ev.encrypted) problems.push("backup not encrypted at rest");
  return problems;
}

export const BACKUP_DRILL_STEPS = [
  "Take a staging-only backup (pnpm db:backup); never drill against production data",
  "Restore into a scratch MySQL database with a different name",
  "Verify row counts on ledger/users/entitlements and the migration table",
  "Verify checksum and that the backup file is encrypted at rest",
  "Record evidence (date, restoredToScratch, rowCountsVerified, checksumVerified, encrypted) in the staging log",
  "Delete the scratch database; keep the drill evidence, not the data",
] as const;

const SECRET_KEY = /password|secret|token|authorization|cookie|dsn|database_url/i;

/** Observability hook: build a redacted structured event. Safe to log. */
export function stagingEvent(event: string, meta: Record<string, unknown> = {}, now = new Date()) {
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) safe[k] = SECRET_KEY.test(k) ? "[REDACTED]" : v;
  return { ts: now.toISOString(), event, environment: "staging-testnet", ...safe };
}

export const OBSERVABILITY_HOOKS = [
  { signal: "liveness", source: "GET /api/live", alert: "non-200 for 2 minutes" },
  { signal: "readiness", source: "GET /api/ready + /healthz", alert: "503 (database/migrations/shutdown) for 2 minutes" },
  { signal: "staging-config", source: "GET /api/staging-readiness", alert: "any blocker appears after deploy" },
  { signal: "errors", source: "Sentry (server + client) + structured JSON logs", alert: "new issue or error-rate spike" },
  { signal: "rate-limits", source: "express-rate-limit standard headers + MySQL store", alert: "auth limiter hits spike (credential stuffing)" },
  { signal: "backups", source: "pnpm db:backup + drill evidence", alert: "no successful backup in 24h or drill evidence >30 days" },
] as const;

/** Exact decisions only Skyler can make. Nothing here spends money. */
export const SKYLER_DECISIONS = [
  { id: "hosting", question: "Where does testnet staging live?", options: ["Single VPS (cheapest, you own patching/backups)", "PaaS e.g. Railway/Render/Fly class (fastest, usage pricing)", "Cloud AWS/GCP/Azure class (production path, most complex)", "Static demo only for now (no persistent accounts)"], blocks: "any staging deploy" },
  { id: "domain", question: "What domain/subdomain for staging (must clearly say testnet, e.g. testnet.<domain>)?", options: ["Use a subdomain of a domain you own", "Register a new domain", "Use the host's free subdomain first"], blocks: "HTTPS, cookies, public link" },
  { id: "budget", question: "Monthly budget cap + billing alert threshold for staging?", options: ["Set a hard cap and alert before any resource is created"], blocks: "signing up for any paid host" },
  { id: "public-demo-link", question: "Publish the demo Space via Share link and send Muse the URL?", options: ["Publish and share link", "Keep demo private for now"], blocks: "public test link announcement" },
  { id: "legal-audit", question: "When do legal counsel + security audit/pentest get engaged?", options: ["Before any real-money/mainnet surface (required)", "Earlier, during staging, for peace of mind"], blocks: "payments, custody, minting, mainnet" },
] as const;

export function stagingReadinessAudit() {
  return {
    decisions: SKYLER_DECISIONS.length,
    observabilityHooks: OBSERVABILITY_HOOKS.length,
    backupDrillSteps: BACKUP_DRILL_STEPS.length,
    honestStatus: "Executable checks + runbook only: nothing deployed, no prod DB, payments, custody, minting, mainnet, gambling, pumping or fake engagement.",
  };
}
