import { createServer } from "node:http";
import express from "express";
import { describe, expect, it } from "vitest";
import {
  parseSentryDsn,
  scrubSentryEvent,
  scrubSentryValue,
  SENTRY_REDACTED,
} from "../shared/sentry";
import { captureServerException } from "./_core/sentry";

const sensitiveKeys = [
  "authorization",
  "Authorization",
  "cookie",
  "cookies",
  "set-cookie",
  "password",
  "passwd",
  "secret",
  "token",
  "access_token",
  "refresh-token",
  "id_token",
  "jwt",
  "api_key",
  "apikey",
  "private_key",
  "privateKey",
  "pgp",
  "mnemonic",
  "seed",
  "session",
  "csrf",
  "stripe",
  "webhook",
  "email",
  "phone",
  "ssn",
  "credit_card",
  "card_number",
  "userEmail",
  "sessionToken",
  "csrfToken",
];

const safeKeys = ["note", "status", "count", "path", "method", "code", "ok", "campaignId"];

describe("Sentry PII scrubbing matrices", () => {
  it.each(sensitiveKeys)("redacts sensitive key %s", (key) => {
    expect(scrubSentryValue("visible-secret", key)).toBe(SENTRY_REDACTED);
  });

  it.each(safeKeys)("keeps non-sensitive key %s", (key) => {
    expect(scrubSentryValue("visible-value", key)).toBe("visible-value");
  });

  it.each([
    "-----BEGIN PGP PRIVATE KEY BLOCK-----\nabc\n-----END PGP PRIVATE KEY BLOCK-----",
    "-----BEGIN PGP PUBLIC KEY BLOCK-----\nabc\n-----END PGP PUBLIC KEY BLOCK-----",
    "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----",
    "Bearer abc.def.ghi",
    "prefix eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.aaa.bbb suffix",
  ])("redacts secret-bearing string %#", (value) => {
    expect(scrubSentryValue(value)).toBe(SENTRY_REDACTED);
  });

  it.each([
    "person@example.com",
    "Contact person@example.com today",
    "alerts@skycoin4444.com failed",
  ])("redacts email material in %#", (value) => {
    const scrubbed = String(scrubSentryValue(value));
    expect(scrubbed).toContain(SENTRY_REDACTED);
    expect(scrubbed).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  });

  it("redacts nested arrays and objects without dropping safe siblings", () => {
    const scrubbed = scrubSentryEvent({
      extra: {
        users: [{ email: "a@example.com", id: 1 }, { email: "b@example.com", id: 2 }],
        note: "keep me",
        nested: { password: "x", count: 3 },
      },
    }) as any;
    expect(scrubbed.extra.users[0].email).toBe(SENTRY_REDACTED);
    expect(scrubbed.extra.users[0].id).toBe(1);
    expect(scrubbed.extra.note).toBe("keep me");
    expect(scrubbed.extra.nested.password).toBe(SENTRY_REDACTED);
    expect(scrubbed.extra.nested.count).toBe(3);
  });

  it("redacts values deeper than the scrub depth limit", () => {
    let nested: Record<string, unknown> = { leaf: "secret" };
    for (let i = 0; i < 10; i += 1) nested = { child: nested };
    const scrubbed = scrubSentryValue(nested) as any;
    let cursor = scrubbed;
    for (let i = 0; i < 9; i += 1) cursor = cursor.child;
    expect(cursor).toBe(SENTRY_REDACTED);
  });

  it.each([
    "https://abcd1234@o123.ingest.sentry.io/456",
    "https://publickey99@sentry.example.com/42",
  ])("parses configured DSN %# and redacts the email-like DSN userinfo in events", (dsn) => {
    expect(parseSentryDsn(dsn)?.dsn).toBe(dsn);
    const scrubbed = scrubSentryValue({ dsn, note: "ok" }) as { dsn: string; note: string };
    expect(scrubbed.note).toBe("ok");
    expect(scrubbed.dsn).toContain(SENTRY_REDACTED);
    expect(scrubbed.dsn).not.toContain(dsn.split("@")[0]!.replace("https://", ""));
  });
});

describe("HTTP error handling contracts", () => {
  async function withErrorApp(run: (base: string) => Promise<void>) {
    const app = express();
    app.get("/api/boom", () => {
      const error = new Error("database password=super-secret") as Error & { status: number };
      error.status = 500;
      throw error;
    });
    app.get("/api/bad-request", () => {
      const error = new Error("filename is required") as Error & { status: number };
      error.status = 400;
      throw error;
    });
    app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = status < 500 ? err.message : "Internal server error";
      if (status >= 500) captureServerException(err, { status });
      if (!res.headersSent) res.status(status).json({ error: message });
    });
    app.use((req, res, next) => {
      if (req.path.startsWith("/api/")) res.status(404).json({ error: "API route not found" });
      else next();
    });
    const server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    try {
      await run(`http://127.0.0.1:${port}`);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  }

  it("hides internal 500 messages from clients", async () => {
    await withErrorApp(async (base) => {
      const response = await fetch(`${base}/api/boom`);
      const body = await response.json();
      expect(response.status).toBe(500);
      expect(body).toEqual({ error: "Internal server error" });
      expect(JSON.stringify(body)).not.toMatch(/password|super-secret|stack/i);
    });
  });

  it("returns the client error message for 400s", async () => {
    await withErrorApp(async (base) => {
      const response = await fetch(`${base}/api/bad-request`);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "filename is required" });
    });
  });

  it("returns JSON 404s for unknown API routes", async () => {
    await withErrorApp(async (base) => {
      const response = await fetch(`${base}/api/does-not-exist`);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "API route not found" });
    });
  });
});
