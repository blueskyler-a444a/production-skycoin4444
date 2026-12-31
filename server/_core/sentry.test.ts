import { afterEach, describe, expect, it } from "vitest";
import {
  injectRuntimeSentryMeta,
  parseSentryDsn,
  resolveConfiguredSentryDsn,
  scrubSentryEvent,
  sentryCspConnectSrc,
  sentryIngestOrigin,
  SENTRY_REDACTED,
} from "../../shared/sentry";
import { productionCspConnectSrc, publicRuntimeConfig, runtimeSentryCspOrigins, runtimeSentryDsnForHtml } from "./runtime-config";
import {
  captureServerException,
  initServerSentry,
  isServerSentryEnabled,
  resetServerSentryForTests,
  serverSentryWouldInit,
} from "./sentry";
import {
  captureClientException,
  initClientSentry,
  resetClientSentryForTests,
  resolveClientSentryDsn,
} from "../../client/src/lib/sentry";

const validDsns = [
  ["https://abcd1234@o123.ingest.sentry.io/456", "https://o123.ingest.sentry.io", "456"],
  ["https://publickey99@o999.ingest.us.sentry.io/42", "https://o999.ingest.us.sentry.io", "42"],
  ["https://publickey99@sentry.example.com/42", "https://sentry.example.com", "42"],
  ["https://publickey99@sentry.example.com:8443/42", "https://sentry.example.com:8443", "42"],
  ["https://publickey99@sentry.example.com/prefix/77", "https://sentry.example.com", "77"],
  ["http://publickey99@localhost/9", "http://localhost", "9"],
  ["http://publickey99@127.0.0.1:9000/9", "http://127.0.0.1:9000", "9"],
  ["https://abcdef12@o1.ingest.sentry.io/1", "https://o1.ingest.sentry.io", "1"],
  ["https://publickey99@errors.example.net/1001", "https://errors.example.net", "1001"],
] as const;

const invalidDsns = [
  undefined,
  null,
  "",
  "   ",
  "not-a-dsn",
  "https://sentry.io/123",
  "https://@o123.ingest.sentry.io/456",
  "https://short@o123.ingest.sentry.io/456",
  "https://abcd1234:secret@o123.ingest.sentry.io/456",
  "http://abcd1234@o123.ingest.sentry.io/456",
  "ftp://abcd1234@o123.ingest.sentry.io/456",
  "javascript:alert(1)",
  "https://abcd1234@o123.ingest.sentry.io/",
  "https://abcd1234@o123.ingest.sentry.io/project",
  "https://abcd1234@o123.ingest.sentry.io/456?foo=1",
  "https://abcd1234@o123.ingest.sentry.io/456#hash",
  "https://abcd 1234@o123.ingest.sentry.io/456",
  `https://abcd1234@o123.ingest.sentry.io/${"1".repeat(600)}`,
  "https://abcd1234@/456",
  "https://abcd1234@o123.ingest.sentry.io/-1",
  "http://abcd1234@example.com/1",
  "https://abcd1234@o123.ingest.sentry.io/456/extra",
] as const;

describe("Sentry DSN parsing", () => {
  it.each(validDsns)("accepts %s", (dsn, origin, projectId) => {
    const parsed = parseSentryDsn(dsn);
    expect(parsed).not.toBeNull();
    expect(parsed?.ingestOrigin).toBe(origin);
    expect(parsed?.projectId).toBe(projectId);
    expect(sentryIngestOrigin(dsn)).toBe(origin);
    expect(sentryCspConnectSrc(dsn)).toEqual([origin]);
    expect(serverSentryWouldInit(dsn)).toBe(true);
  });

  it.each(invalidDsns)("rejects invalid DSN %#", (dsn) => {
    expect(parseSentryDsn(dsn)).toBeNull();
    expect(sentryIngestOrigin(dsn)).toBeNull();
    expect(sentryCspConnectSrc(dsn)).toEqual([]);
    expect(serverSentryWouldInit(dsn)).toBe(false);
  });

  it("prefers the first valid configured DSN", () => {
    expect(resolveConfiguredSentryDsn("", "not-a-dsn", validDsns[0][0])?.projectId).toBe("456");
    expect(resolveConfiguredSentryDsn(undefined, null, "")).toBeNull();
  });
});

describe("Sentry CSP and runtime config", () => {
  it("derives no ingest origin when the DSN is unset", () => {
    expect(runtimeSentryCspOrigins({})).toEqual([]);
    expect(runtimeSentryDsnForHtml({})).toBeNull();
    expect(publicRuntimeConfig({})).toEqual({
      sentryEnabled: false,
      sentryIngestOrigin: null,
    });
    expect(productionCspConnectSrc({})).toEqual(["'self'", "https:", "wss:", "ws:"]);
  });

  it("exposes only the ingest origin for a configured DSN", () => {
    const env = { SENTRY_DSN: validDsns[0][0] };
    expect(runtimeSentryCspOrigins(env)).toEqual(["https://o123.ingest.sentry.io"]);
    expect(publicRuntimeConfig(env)).toEqual({
      sentryEnabled: true,
      sentryIngestOrigin: "https://o123.ingest.sentry.io",
    });
    expect(JSON.stringify(publicRuntimeConfig(env))).not.toContain("abcd1234");
    expect(productionCspConnectSrc(env)).toEqual([
      "'self'",
      "https:",
      "wss:",
      "ws:",
      "https://o123.ingest.sentry.io",
    ]);
  });

  it("does not add a CSP origin for an invalid configured DSN", () => {
    expect(productionCspConnectSrc({ SENTRY_DSN: "https://not-a-dsn" })).toEqual([
      "'self'",
      "https:",
      "wss:",
      "ws:",
    ]);
  });

  it("injects an empty runtime meta tag when Sentry is disabled", () => {
    const html = "<html><head></head><body></body></html>";
    expect(injectRuntimeSentryMeta(html, null)).toContain(
      '<meta name="skycoin-runtime-sentry-dsn" content="" />',
    );
  });

  it("escapes a configured DSN before writing it into HTML", () => {
    const html = '<html><head><meta name="skycoin-runtime-sentry-dsn" content="" /></head></html>';
    const injected = injectRuntimeSentryMeta(html, 'https://abcd1234@o123.ingest.sentry.io/456');
    expect(injected).toContain('content="https://abcd1234@o123.ingest.sentry.io/456"');
    expect(injectRuntimeSentryMeta(html, 'https://x"onclick=alert(1)')).toContain("&quot;");
  });

  it("resolves a client DSN from runtime config before Vite env", () => {
    expect(resolveClientSentryDsn({ runtimeDsn: "", viteDsn: "" })).toBeNull();
    expect(resolveClientSentryDsn({ runtimeDsn: "bad", viteDsn: validDsns[2][0] })).toBe(validDsns[2][0]);
    expect(resolveClientSentryDsn({ runtimeDsn: validDsns[0][0], viteDsn: validDsns[2][0] })).toBe(validDsns[0][0]);
  });
});

describe("Sentry PII scrubbing", () => {
  const sensitiveCases = [
    { authorization: "Bearer abc.def.ghi" },
    { cookie: "sid=secret" },
    { password: "hunter2" },
    { token: "raw-token" },
    { jwt: "anything" },
    { apiKey: "xyz" },
    { privateKey: "-----BEGIN PRIVATE KEY-----" },
    { pgp: "material" },
    { email: "person@example.com" },
    { mnemonic: "word word word" },
    { session: "cookie-value" },
    { "set-cookie": "sid=secret" },
    { csrf: "csrf-token" },
    { stripe: "sk_live_example" },
    { phone: "555-0100" },
    { ssn: "000-00-0000" },
    { credit_card: "4111111111111111" },
    { refresh_token: "rrr" },
    { access_token: "aaa" },
  ];

  it.each(sensitiveCases)("redacts sensitive object %#", (payload) => {
    const scrubbed = scrubSentryEvent({ extra: payload }) as { extra: Record<string, string> };
    expect(Object.values(scrubbed.extra)).toEqual([SENTRY_REDACTED]);
  });

  it("redacts nested request headers, cookies, and PGP blocks", () => {
    const scrubbed = scrubSentryEvent({
      request: {
        headers: {
          authorization: "Bearer abc",
          cookie: "sid=1",
          "content-type": "application/json",
        },
        cookies: { sid: "1" },
        data: {
          password: "secret",
          note: "hello",
          nested: { refresh_token: "rrr", ok: true },
        },
      },
      user: { email: "person@example.com", id: "42" },
      extra: {
        body: "-----BEGIN PGP PRIVATE KEY BLOCK-----\nabc\n-----END PGP PRIVATE KEY BLOCK-----",
        jwt: "prefix eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.aaa.bbb suffix",
      },
    }) as any;

    expect(scrubbed.request.headers.authorization).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.headers.cookie).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.headers["content-type"]).toBe("application/json");
    expect(scrubbed.request.cookies).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.data.password).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.data.note).toBe("hello");
    expect(scrubbed.request.data.nested.refresh_token).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.data.nested.ok).toBe(true);
    expect(scrubbed.user.email).toBe(SENTRY_REDACTED);
    expect(scrubbed.user.id).toBe("42");
    expect(scrubbed.extra.body).toBe(SENTRY_REDACTED);
    expect(scrubbed.extra.jwt).toBe(SENTRY_REDACTED);
  });

  it("normalizes Headers, tuple headers, and raw Node headers before scrubbing", () => {
    const browserHeaders = new Headers([
      ["authorization", "Bearer browser-secret"],
      ["x-api-key", "browser-api-secret"],
      ["x-trace-id", "trace-safe"],
    ]);
    const scrubbed = scrubSentryEvent({
      request: {
        headers: browserHeaders,
        extraHeaders: [
          ["Cookie", "session=tuple-secret"],
          ["X-Request-Id", "request-safe"],
        ],
        rawHeaders: ["Authorization", "Bearer node-secret", "X-Trace-Id", "node-trace-safe"],
      },
    }) as {
      request: {
        headers: Record<string, string>;
        extraHeaders: Record<string, string>;
        rawHeaders: Record<string, string>;
      };
    };

    expect(scrubbed.request.headers.authorization).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.headers["x-api-key"]).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.headers["x-trace-id"]).toBe("trace-safe");
    expect(scrubbed.request.extraHeaders.Cookie).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.extraHeaders["X-Request-Id"]).toBe("request-safe");
    expect(scrubbed.request.rawHeaders.Authorization).toBe(SENTRY_REDACTED);
    expect(scrubbed.request.rawHeaders["X-Trace-Id"]).toBe("node-trace-safe");
  });

  it("redacts email addresses that appear in free-form strings", () => {
    const scrubbed = scrubSentryEvent({ message: "contact person@example.com please" }) as { message: string };
    expect(scrubbed.message).toContain(SENTRY_REDACTED);
    expect(scrubbed.message).not.toContain("person@example.com");
  });

  it("redacts email addresses even when a free-form string exceeds 320 characters", () => {
    const message = `${"context ".repeat(60)}contact long-message@example.com`;
    expect(message.length).toBeGreaterThan(320);
    const scrubbed = scrubSentryEvent({ message }) as { message: string };
    expect(scrubbed.message).toContain(SENTRY_REDACTED);
    expect(scrubbed.message).not.toContain("long-message@example.com");
  });

  it("scrubs Error messages, stacks, causes, aggregate errors, and custom fields", () => {
    const cause = new Error("caused by contact cause@example.com");
    const error = new Error("request failed for user@example.com", { cause });
    Object.assign(error, { apiToken: "sensitive-token", context: "contact extra@example.org" });
    const scrubbed = scrubSentryEvent({ error }) as {
      error: { message: string; stack?: string; cause: { message: string }; apiToken: string; context: string };
    };

    expect(scrubbed.error.message).toContain(SENTRY_REDACTED);
    expect(scrubbed.error.message).not.toContain("user@example.com");
    expect(scrubbed.error.stack).not.toContain("user@example.com");
    expect(scrubbed.error.cause.message).toContain(SENTRY_REDACTED);
    expect(scrubbed.error.cause.message).not.toContain("cause@example.com");
    expect(scrubbed.error.apiToken).toBe(SENTRY_REDACTED);
    expect(scrubbed.error.context).not.toContain("extra@example.org");
  });

  it("scrubs AggregateError member errors", () => {
    const aggregate = new AggregateError(
      [new Error("failed for aggregate@example.com")],
      "multiple operations failed",
    );
    const scrubbed = scrubSentryEvent({ error: aggregate }) as {
      error: { errors: Array<{ message: string }> };
    };
    expect(scrubbed.error.errors[0].message).toContain(SENTRY_REDACTED);
    expect(scrubbed.error.errors[0].message).not.toContain("aggregate@example.com");
  });

  it("redacts sensitive URL query and fragment parameters without hiding safe parameters", () => {
    const scrubbed = scrubSentryEvent({
      request: {
        url: "https://example.test/reset?token=reset-secret&campaign=spring&api_key=private-key",
      },
      message: "callback https://example.test/auth#access_token=fragment-secret&state=welcome",
    }) as { request: { url: string }; message: string };

    const requestUrl = new URL(scrubbed.request.url);
    expect(requestUrl.searchParams.get("token")).toBe(SENTRY_REDACTED);
    expect(requestUrl.searchParams.get("api_key")).toBe(SENTRY_REDACTED);
    expect(requestUrl.searchParams.get("campaign")).toBe("spring");
    expect(scrubbed.request.url).not.toContain("reset-secret");
    expect(scrubbed.request.url).not.toContain("private-key");
    expect(scrubbed.message).not.toContain("fragment-secret");
    expect(scrubbed.message).toContain(SENTRY_REDACTED);
    expect(scrubbed.message).toContain("state=welcome");
  });

  it("removes embedded URL credentials before Sentry capture", () => {
    const scrubbed = scrubSentryEvent({
      message: "request https://user:password@example.test/private",
    }) as { message: string };
    expect(scrubbed.message).not.toContain("user");
    expect(scrubbed.message).not.toContain("password");
    expect(scrubbed.message).toContain("https://example.test/private");
  });

  it("redacts every email address in a free-form message", () => {
    const message = "from first@example.com to second@example.org; copy third+tag@example.net";
    const scrubbed = scrubSentryEvent({ message }) as { message: string };
    expect(scrubbed.message).toBe(
      `from ${SENTRY_REDACTED} to ${SENTRY_REDACTED}; copy ${SENTRY_REDACTED}`,
    );
    expect(scrubbed.message).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  });
});

describe("Sentry unset-DSN no-op", () => {
  afterEach(() => {
    resetServerSentryForTests();
  });

  it("does not initialize the server SDK when SENTRY_DSN is unset", async () => {
    await expect(initServerSentry({})).resolves.toBe(false);
    expect(isServerSentryEnabled({})).toBe(false);
  });

  it("does not initialize the server SDK when SENTRY_DSN is invalid", async () => {
    await expect(initServerSentry({ SENTRY_DSN: "https://not-valid" })).resolves.toBe(false);
    expect(isServerSentryEnabled({ SENTRY_DSN: "https://not-valid" })).toBe(false);
  });

  it("does not capture server exceptions when Sentry stayed disabled", () => {
    expect(() => captureServerException(new Error("preview failure"), { authorization: "Bearer secret" })).not.toThrow();
    expect(isServerSentryEnabled({})).toBe(false);
  });
});

describe("Sentry client unset-DSN no-op", () => {
  afterEach(() => {
    resetClientSentryForTests();
  });

  it("does not initialize the browser SDK when no DSN is available", async () => {
    await expect(initClientSentry(null)).resolves.toBe(false);
    await expect(initClientSentry("")).resolves.toBe(false);
    await expect(initClientSentry("https://not-a-dsn")).resolves.toBe(false);
  });

  it("does not capture browser exceptions when Sentry stayed disabled", async () => {
    await expect(captureClientException(new Error("preview failure"))).resolves.toBeUndefined();
  });
});
