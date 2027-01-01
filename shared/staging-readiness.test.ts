import { describe, expect, it } from "vitest";
import {
  auditRateLimits, auditSecurityHeaders, EXPECTED_RATE_LIMITS, operationalChecks,
  readinessReport, SKYLER_DECISIONS, stagingEvent, stagingReadinessAudit,
  validateBackupDrill, validateStagingEnv,
} from "./staging-readiness";

const goodEnv = {
  SKY_ENVIRONMENT: "staging-testnet", NODE_ENV: "production", CHAIN_ID: "11155111",
  DATABASE_URL: "mysql://example", JWT_SECRET: "x".repeat(48), SESSION_SECRET: "y",
  SEPOLIA_RPC_URL: "https://sepolia.example", PUBLIC_TESTNET_LABEL: "true",
  SENTRY_DSN: "https://example", WAVE1_PERSISTENCE: "memory",
};

describe("staging readiness", () => {
  it("accepts a safe testnet env and never echoes secret values", () => {
    const checks = validateStagingEnv(goodEnv);
    expect(checks.filter((c) => !c.ok && c.severity === "blocker")).toEqual([]);
    expect(JSON.stringify(checks)).not.toContain("mysql://example");
    expect(JSON.stringify(checks)).not.toContain("x".repeat(48));
  });
  it("blocks mainnet, financial flags, missing label and short JWT", () => {
    const checks = validateStagingEnv({ ...goodEnv, CHAIN_ID: "1", ENABLE_FINANCIAL_FEATURES: "true", PUBLIC_TESTNET_LABEL: "false", JWT_SECRET: "short" });
    const ids = checks.filter((c) => !c.ok).map((c) => c.id);
    expect(ids).toContain("chain-sepolia");
    expect(ids).toContain("flag-enable_financial_features");
    expect(ids).toContain("testnet-label");
    expect(ids).toContain("jwt-length");
  });
  it("blocks drizzle Wave1 mode until migration verified", () => {
    const bad = validateStagingEnv({ ...goodEnv, WAVE1_PERSISTENCE: "drizzle" });
    expect(bad.find((c) => c.id === "wave1-persistence")?.ok).toBe(false);
    const ok = validateStagingEnv({ ...goodEnv, WAVE1_PERSISTENCE: "drizzle", WAVE1_MIGRATION_VERIFIED: "true" });
    expect(ok.find((c) => c.id === "wave1-persistence")?.ok).toBe(true);
  });
  it("report is not_ready with blockers, ready only for Skyler decision otherwise", () => {
    expect(readinessReport(validateStagingEnv({})).status).toBe("not_ready");
    const ready = readinessReport(validateStagingEnv(goodEnv));
    expect(ready.status).toBe("ready_for_skyler_deploy_decision");
    expect(ready.honestStatus).toContain("never authorizes production");
  });
  it("operational checks require fresh verified backup drill", () => {
    const now = new Date("2027-01-01T00:00:00Z");
    const base = { databaseHealthy: true, migrationsApplied: 58, wave1MigrationVerified: false, securityHeadersOk: true, rateLimitsOk: true, structuredLogging: true, sentryConfigured: true };
    expect(operationalChecks({ ...base, backupDrill: null }, now).find((c) => c.id === "backup-restore-drill")?.ok).toBe(false);
    const fresh = { completedAt: "2026-12-31T00:00:00Z", restoredToScratch: true, rowCountsVerified: true, checksumVerified: true, encrypted: true };
    expect(validateBackupDrill(fresh, now)).toEqual([]);
    expect(validateBackupDrill({ ...fresh, completedAt: "2026-01-01T00:00:00Z" }, now).join(" ")).toContain("older than 30 days");
  });
  it("audits security headers including broad connect-src finding", () => {
    const good = { "content-security-policy": "default-src 'self'; frame-ancestors 'none'; object-src 'none'; connect-src 'self' https://sepolia.example", "strict-transport-security": "max-age=31536000", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "permissions-policy": "camera=()" };
    expect(auditSecurityHeaders(good)).toEqual([]);
    expect(auditSecurityHeaders({ ...good, "content-security-policy": good["content-security-policy"] + " https:" }).join(" ")).toContain("connect-src");
    expect(auditSecurityHeaders({}).length).toBeGreaterThan(3);
  });
  it("audits rate limits against expected ceilings", () => {
    expect(auditRateLimits(EXPECTED_RATE_LIMITS)).toEqual([]);
    expect(auditRateLimits(EXPECTED_RATE_LIMITS.filter((c) => c.name !== "auth")).join(" ")).toContain("missing auth");
    expect(auditRateLimits(EXPECTED_RATE_LIMITS.map((c) => c.name === "auth" ? { ...c, max: 500 } : c)).join(" ")).toContain("auth");
  });
  it("redacts secrets in observability events and lists Skyler decisions", () => {
    const ev = stagingEvent("deploy.check", { DATABASE_URL: "mysql://secret", ok: true });
    expect(JSON.stringify(ev)).not.toContain("mysql://secret");
    expect(SKYLER_DECISIONS.map((d) => d.id)).toEqual(["hosting", "domain", "budget", "public-demo-link", "legal-audit"]);
    expect(stagingReadinessAudit().honestStatus).toContain("nothing deployed");
  });
});
