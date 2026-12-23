import { createServer, request as httpRequest } from "node:http";
import express from "express";
import { afterEach, describe, expect, it } from "vitest";
import {
  assertAllowedOAuthRedirectUri,
  canonicalHostRedirect,
  canonicalRequiresSecureCookies,
  corsAllowlist,
  decodeOAuthState,
  getAllowedOrigins,
  isAllowedOrigin,
  isLocalHostname,
} from "./_core/canonical-origin";
import { getSessionCookieOptions } from "./_core/cookies";
import { assertSafeCronExpression } from "./_core/cron-expression";
import { getObjectStorageBackend, isObjectStorageConfigured, readS3StorageConfig, s3ConfigIsPartial } from "./_core/objectStorage";
import { registerStorageProxy } from "./_core/storageProxy";
import { productionCspConnectSrc, publicRuntimeConfig, runtimeSentryCspOrigins } from "./_core/runtime-config";
import { securityHeaders } from "./_core/security-headers";
import { csrfProtection, inputValidator } from "./production-integrations";
import {
  escapeHtmlAttribute,
  injectRuntimeSentryMeta,
  parseSentryDsn,
  sentryCspConnectSrc,
} from "@shared/sentry";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  Object.assign(process.env, ORIGINAL_ENV);
});

async function withApp(
  setup: (app: express.Express) => void,
  run: (base: string) => Promise<void>,
) {
  const app = express();
  setup(app);
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

const validCrons = [
  "0 * * * *",
  "*/5 * * * *",
  "0 0 * * *",
  "15 3 * * 1",
  "0 0 1 1 *",
  "0 0 * * MON",
  "0 0 1 JAN *",
  "0 0 1-15 * *",
  "0 */10 * * * *",
  "30 8 * * 1-5",
  "0 0,12 * * *",
  "0 9-17 * * MON-FRI",
];

const invalidCrons: unknown[] = [
  "",
  "* * * *",
  "* * * * * * *",
  "0 0 0 0 0",
  "60 * * * *",
  "* 24 * * *",
  "* * 32 * *",
  "* * * 13 *",
  "* * * * 8",
  "0 0 */0 * *",
  "0 0/10 * * * *",
  `0 ${"*,".repeat(20)}* * * *`,
  "0 0 * * *; DROP TABLE users",
  "not a cron",
  12,
  null,
  "0 0 * * * * *",
  "0 0 * * * * extra",
  "a".repeat(80),
];

describe("canonical origin, CORS, and cookie security", () => {
  it.each([
    ["localhost", true],
    ["127.0.0.1", true],
    ["::1", true],
    ["skycoin4444.com", false],
    ["", false],
  ] as const)("classifies local hostname %s", (hostname, local) => {
    expect(isLocalHostname(hostname)).toBe(local);
  });

  it("builds the production allowlist from canonical origin and CORS extras", () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    process.env.PUBLIC_URL = "https://skycoin4444.com";
    process.env.CORS_ORIGINS = "https://staging.skycoin4444.com, not-a-url";
    const origins = getAllowedOrigins();
    expect(origins.has("https://skycoin4444.com")).toBe(true);
    expect(origins.has("https://www.skycoin4444.com")).toBe(true);
    expect(origins.has("https://staging.skycoin4444.com")).toBe(true);
    expect(isAllowedOrigin("https://evil.example")).toBe(false);
    expect(isAllowedOrigin(undefined)).toBe(false);
  });

  it.each([
    "https://skycoin4444.com/steal",
    "https://skycoin4444.com/api/oauth/callback?next=https://evil.example",
    "https://skycoin4444.com/api/oauth/callback#frag",
    "ftp://skycoin4444.com/api/oauth/callback",
    "not-a-url",
  ])("rejects OAuth redirect %s", (uri) => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    expect(() => assertAllowedOAuthRedirectUri(uri)).toThrow();
  });

  it("rejects oversized or undecodable OAuth state", () => {
    expect(() => decodeOAuthState("")).toThrow(/Invalid OAuth state/);
    expect(() => decodeOAuthState("a".repeat(2049))).toThrow(/Invalid OAuth state/);
  });

  it("redirects production alias hosts and leaves health probes alone", async () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    await withApp((app) => {
      app.use(canonicalHostRedirect);
      app.get("/api/health", (_req, res) => res.json({ ok: true }));
      app.get("/about", (_req, res) => res.send("about"));
    }, async (base) => {
      const health = await fetch(`${base}/api/health`, { headers: { host: "www.skycoin4444.com" }, redirect: "manual" });
      expect(health.status).toBe(200);

      const about = await new Promise<{ status: number; location: string | undefined }>((resolve, reject) => {
        const req = httpRequest(`${base}/about`, { headers: { host: "skycoin4444.net" } }, (res) => {
          res.resume();
          resolve({ status: res.statusCode ?? 0, location: res.headers.location });
        });
        req.on("error", reject);
        req.end();
      });
      expect(about.status).toBe(301);
      expect(about.location).toBe("https://skycoin4444.com/about");
    });
  });

  it("answers CORS preflight only for allowed origins", async () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    await withApp((app) => {
      app.use(corsAllowlist);
      app.get("/api/live", (_req, res) => res.json({ status: "live" }));
    }, async (base) => {
      const allowed = await fetch(`${base}/api/live`, {
        method: "OPTIONS",
        headers: { origin: "https://skycoin4444.com" },
      });
      expect(allowed.status).toBe(204);
      expect(allowed.headers.get("access-control-allow-origin")).toBe("https://skycoin4444.com");
      expect(allowed.headers.get("access-control-allow-credentials")).toBe("true");

      const denied = await fetch(`${base}/api/live`, {
        method: "OPTIONS",
        headers: { origin: "https://evil.example" },
      });
      expect(denied.status).toBe(403);
      expect(denied.headers.get("access-control-allow-origin")).toBeNull();
    });
  });

  it("sets httpOnly lax cookies and marks them secure behind HTTPS", () => {
    const insecure = getSessionCookieOptions({
      protocol: "http",
      headers: {},
      hostname: "localhost",
    } as any);
    expect(insecure).toMatchObject({ httpOnly: true, path: "/", sameSite: "lax", secure: false });

    const forwarded = getSessionCookieOptions({
      protocol: "http",
      headers: { "x-forwarded-proto": "https" },
      hostname: "skycoin4444.com",
    } as any);
    expect(forwarded.secure).toBe(true);
  });

  it("requires secure cookies on the canonical HTTPS host", () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    expect(canonicalRequiresSecureCookies({ headers: { host: "skycoin4444.com" }, hostname: "skycoin4444.com" } as any)).toBe(true);
    expect(canonicalRequiresSecureCookies({ headers: { host: "localhost" }, hostname: "localhost" } as any)).toBe(false);
  });
});

describe("CSP, runtime config, and Sentry DSN parsing", () => {
  it("emits production security headers including a restrictive CSP", async () => {
    process.env.NODE_ENV = "production";
    await withApp((app) => {
      app.use(securityHeaders());
      app.get("/about", (_req, res) => res.send("ok"));
    }, async (base) => {
      const response = await fetch(`${base}/about`);
      const csp = response.headers.get("content-security-policy") || "";
      expect(csp).toMatch(/default-src 'self'/);
      expect(csp).toMatch(/object-src 'none'/);
      expect(csp).toMatch(/frame-ancestors 'none'/);
      expect(csp).toMatch(/base-uri 'self'/);
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(response.headers.get("x-frame-options") || csp).toBeTruthy();
    });
  });

  it("keeps CSP off outside production", async () => {
    process.env.NODE_ENV = "development";
    await withApp((app) => {
      app.use(securityHeaders());
      app.get("/about", (_req, res) => res.send("ok"));
    }, async (base) => {
      const response = await fetch(`${base}/about`);
      expect(response.headers.get("content-security-policy")).toBeNull();
    });
  });

  it("keeps runtime Sentry disabled without a DSN and never returns the DSN", () => {
    expect(publicRuntimeConfig({})).toEqual({ sentryEnabled: false, sentryIngestOrigin: null });
    expect(runtimeSentryCspOrigins({})).toEqual([]);
    expect(productionCspConnectSrc({})).toEqual(["'self'", "https:", "wss:", "ws:"]);
  });

  it.each([
    ["https://publickey99@o123.ingest.sentry.io/456", "https://o123.ingest.sentry.io"],
    ["https://abcd1234@sentry.example.com:8443/42", "https://sentry.example.com:8443"],
    ["http://publickey99@localhost/7", "http://localhost"],
  ] as const)("parses DSN %#", (dsn, origin) => {
    const parsed = parseSentryDsn(dsn);
    expect(parsed?.ingestOrigin).toBe(origin);
    expect(sentryCspConnectSrc(dsn)).toEqual([origin]);
  });

  it.each([
    "",
    "not-a-dsn",
    "https://short@o123.ingest.sentry.io/456",
    "https://publickey99:secret@o123.ingest.sentry.io/456",
    "https://publickey99@o123.ingest.sentry.io/not-numeric",
    "https://publickey99@o123.ingest.sentry.io/456?x=1",
    "https://publickey99@o123.ingest.sentry.io/456#hash",
    "http://publickey99@o123.ingest.sentry.io/456",
    "ftp://publickey99@o123.ingest.sentry.io/456",
    "https://publickey99@o123.ingest.sentry.io/456 with space",
    12,
    null,
  ])("rejects invalid DSN %#", (value) => {
    expect(parseSentryDsn(value)).toBeNull();
  });

  it("escapes runtime Sentry meta attributes and injects or replaces the tag", () => {
    expect(escapeHtmlAttribute(`a&b"c<d>`)).toBe("a&amp;b&quot;c&lt;d&gt;");
    const injected = injectRuntimeSentryMeta("<html><head></head><body></body></html>", "https://publickey99@o1.ingest.sentry.io/1");
    expect(injected).toContain('name="skycoin-runtime-sentry-dsn"');
    const replaced = injectRuntimeSentryMeta(
      '<html><head><meta name="skycoin-runtime-sentry-dsn" content="old" /></head></html>',
      null,
    );
    expect(replaced).toContain('content=""');
    expect(replaced).not.toContain('content="old"');
  });
});

describe("cron, CSRF, input sanitization, and storage fail-closed gates", () => {
  it.each(validCrons)("accepts cron %s", (cron) => {
    expect(assertSafeCronExpression(cron)).toBe(cron);
  });

  it.each(invalidCrons)("rejects cron %#", (cron) => {
    expect(() => assertSafeCronExpression(cron)).toThrow();
  });

  it("issues single-use CSRF tokens bound to a session", () => {
    const token = csrfProtection.generateToken("sprint66-session");
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(csrfProtection.validateToken("sprint66-session", token)).toBe(true);
    expect(csrfProtection.validateToken("sprint66-session", token)).toBe(false);
    expect(csrfProtection.validateToken("other-session", token)).toBe(false);
    const rotated = csrfProtection.rotateToken("sprint66-session");
    expect(rotated).not.toBe(token);
    expect(csrfProtection.validateToken("sprint66-session", rotated)).toBe(true);
  });

  it.each([
    ["<script>alert(1)</script>Hello", "Hello"],
    ["<b>bold</b>", "bold"],
    ["javascript:alert(1)", "alert(1)"],
    ["onclick=alert(1)", "alert(1)"],
    ["  padded  ", "padded"],
  ] as const)("sanitizes untrusted text %#", (input, expected) => {
    expect(inputValidator.sanitizeText(input)).toBe(expected);
  });

  it.each([
    ["<script>evil()</script>", true],
    ["javascript:alert(1)", true],
    ["<iframe src=x>", true],
    ["safe text", false],
  ] as const)("detects XSS %#", (input, detected) => {
    expect(inputValidator.detectXSS(input)).toBe(detected);
  });

  it.each([
    ["'; DROP TABLE users; --", true],
    ["UNION SELECT password FROM users", true],
    ["normal text", false],
  ] as const)("detects SQL injection %#", (input, detected) => {
    expect(inputValidator.detectSQLInjection(input)).toBe(detected);
  });

  it("records XSS and SQLi threats while returning sanitized text", () => {
    const result = inputValidator.validateAndSanitize("<script>xss</script>Hello", { checkSQLi: true });
    expect(result.threats).toContain("xss");
    expect(result.safe).toBe("Hello");
  });

  it("keeps object storage fail-closed when unset or partial", () => {
    delete process.env.S3_BUCKET;
    delete process.env.S3_ACCESS_KEY_ID;
    delete process.env.S3_SECRET_ACCESS_KEY;
    delete process.env.S3_REGION;
    delete process.env.S3_ENDPOINT;
    delete process.env.R2_BUCKET;
    delete process.env.R2_ACCESS_KEY_ID;
    delete process.env.R2_SECRET_ACCESS_KEY;
    delete process.env.R2_REGION;
    delete process.env.R2_ENDPOINT;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.AWS_REGION;
    delete process.env.BUILT_IN_FORGE_API_URL;
    delete process.env.BUILT_IN_FORGE_API_KEY;
    expect(readS3StorageConfig()).toBeNull();
    expect(s3ConfigIsPartial()).toBe(false);
    expect(getObjectStorageBackend()).toBe("none");
    expect(isObjectStorageConfigured()).toBe(false);

    process.env.S3_BUCKET = "partial-bucket";
    expect(s3ConfigIsPartial()).toBe(true);
    expect(readS3StorageConfig()).toBeNull();
    expect(getObjectStorageBackend()).toBe("none");
  });

  it("blocks storage path traversal and serves founder fallbacks without a bucket", async () => {
    await withApp((app) => {
      registerStorageProxy(app);
    }, async (base) => {
      const traversal = await fetch(`${base}/manus-storage/foo..bar`);
      expect(traversal.status).toBe(400);

      const missing = await fetch(`${base}/manus-storage/does-not-exist.bin`);
      expect(missing.status).toBe(503);

      const portrait = await fetch(`${base}/manus-storage/skyler-spillers-profile_06dba1f2.png`);
      expect(portrait.status).toBe(200);
      expect(portrait.headers.get("content-type") || "").toMatch(/image\/jpeg/);
    });
  });
});
