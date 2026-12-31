/**
 * Shared Sentry helpers. These functions never contact Sentry and never
 * require a DSN. Callers must no-op when parseSentryDsn() returns null.
 */

export const SENTRY_REDACTED = "[Filtered]";

const SENSITIVE_KEY =
  /^(authorization|cookie|cookies|set-cookie|password|passwd|secret|token|access[_-]?token|refresh[_-]?token|id[_-]?token|jwt|api[_-]?key|apikey|private[_-]?key|pgp|mnemonic|seed|session|csrf|stripe|webhook|email|phone|ssn|credit[_-]?card|card[_-]?number)$/i;

const SENSITIVE_KEY_FRAGMENT =
  /(authorization|cookie|password|secret|token|jwt|api[_-]?key|private[_-]?key|pgp|mnemonic|session|csrf|email)/i;

const JWT_LIKE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9._-]+\.[A-Za-z0-9._-]+\b/;
const PGP_BLOCK = /-----BEGIN [A-Z0-9 ]*(?:PGP|PRIVATE KEY)[A-Z0-9 ]*-----/i;
const BEARER = /\bBearer\s+[A-Za-z0-9._\-+=/]+\b/i;
const EMAIL = /\b[A-Z0-9._%+-]{1,320}@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

export interface ParsedSentryDsn {
  dsn: string;
  protocol: "https" | "http";
  publicKey: string;
  host: string;
  port: string;
  projectId: string;
  ingestOrigin: string;
}

function isLocalHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

export function parseSentryDsn(value: unknown): ParsedSentryDsn | null {
  if (typeof value !== "string") return null;
  const dsn = value.trim();
  if (!dsn || dsn.length > 512) return null;
  if (/[\s<>'"]/.test(dsn)) return null;

  let url: URL;
  try {
    url = new URL(dsn);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.protocol === "http:" && !isLocalHost(url.hostname)) return null;
  if (!url.username || url.username.length < 8) return null;
  if (url.password) return null;
  if (!url.hostname) return null;
  if (url.search || url.hash) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  const projectId = parts.at(-1) ?? "";
  if (!/^\d+$/.test(projectId)) return null;

  const protocol = url.protocol === "https:" ? "https" : "http";
  const ingestOrigin = url.port
    ? `${protocol}://${url.hostname}:${url.port}`
    : `${protocol}://${url.hostname}`;

  return {
    dsn,
    protocol,
    publicKey: url.username,
    host: url.hostname,
    port: url.port,
    projectId,
    ingestOrigin,
  };
}

export function sentryIngestOrigin(value: unknown): string | null {
  return parseSentryDsn(value)?.ingestOrigin ?? null;
}

export function resolveConfiguredSentryDsn(
  ...candidates: Array<string | undefined | null>
): ParsedSentryDsn | null {
  for (const candidate of candidates) {
    const parsed = parseSentryDsn(candidate);
    if (parsed) return parsed;
  }
  return null;
}

export function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function injectRuntimeSentryMeta(html: string, dsn: string | null): string {
  const content = dsn ? escapeHtmlAttribute(dsn) : "";
  const tag = `<meta name="skycoin-runtime-sentry-dsn" content="${content}" />`;
  if (/<meta\s+name=["']skycoin-runtime-sentry-dsn["'][^>]*>/i.test(html)) {
    return html.replace(/<meta\s+name=["']skycoin-runtime-sentry-dsn["'][^>]*>/i, tag);
  }
  if (html.includes("</head>")) {
    return html.replace("</head>", `    ${tag}\n  </head>`);
  }
  return `${tag}\n${html}`;
}

function shouldRedactKey(key: string): boolean {
  return SENSITIVE_KEY.test(key) || SENSITIVE_KEY_FRAGMENT.test(key);
}

function scrubUrl(value: string): string {
  return value.replace(/\bhttps?:\/\/[^\s<>"']+/gi, (candidate) => {
    // Keep sentence punctuation outside the URL so the surrounding message is preserved.
    const trailing = candidate.match(/[),.;!?]+$/)?.[0] ?? "";
    const rawUrl = trailing ? candidate.slice(0, -trailing.length) : candidate;
    let url: URL;
    try {
      url = new URL(rawUrl);
    } catch {
      return candidate;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") return candidate;

    // URLs can carry credentials and secrets outside structured request headers.
    if (url.password) {
      // Remove paired username/password credentials entirely.
      url.username = "";
      url.password = "";
    } else if (url.username) {
      // DSN-style public keys can look like email addresses; mark them visibly.
      url.username = SENTRY_REDACTED;
    }
    for (const key of Array.from(url.searchParams.keys())) {
      if (shouldRedactKey(key)) url.searchParams.set(key, SENTRY_REDACTED);
    }

    // OAuth and reset flows sometimes place credentials in the URL fragment.
    if (url.hash.length > 1) {
      const fragment = url.hash.slice(1);
      const params = new URLSearchParams(fragment.startsWith("?") ? fragment.slice(1) : fragment);
      let changed = false;
      for (const key of Array.from(params.keys())) {
        if (shouldRedactKey(key)) {
          params.set(key, SENTRY_REDACTED);
          changed = true;
        }
      }
      if (changed) url.hash = params.toString();
    }

    // URL serialisation percent-encodes square brackets; restore the visible
    // marker so event reviewers can recognize that redaction occurred.
    return url.toString().replace(/%5BFiltered%5D/gi, SENTRY_REDACTED) + trailing;
  });
}

function scrubString(value: string): string {
  if (PGP_BLOCK.test(value) || JWT_LIKE.test(value) || BEARER.test(value)) {
    return SENTRY_REDACTED;
  }
  // Scrub URL query/fragment credentials before free-form PII filtering.
  const withUrlSecretsRemoved = scrubUrl(value);
  // Scrub the entire string: truncation or long stack messages must not bypass PII filtering.
  return withUrlSecretsRemoved.replace(EMAIL, SENTRY_REDACTED);
}

function normalizeHeaderCollection(value: unknown, rawHeaders = false): unknown {
  if (typeof Headers !== "undefined" && value instanceof Headers) {
    return Object.fromEntries(value.entries());
  }

  if (Array.isArray(value)) {
    if (value.every((entry) => Array.isArray(entry) && typeof entry[0] === "string")) {
      return Object.fromEntries(value as Array<[string, unknown]>);
    }
    if (
      rawHeaders &&
      value.length % 2 === 0 &&
      value.every((entry, index) => index % 2 !== 0 || typeof entry === "string")
    ) {
      const output: Record<string, unknown> = {};
      for (let index = 0; index < value.length; index += 2) {
        output[String(value[index])] = value[index + 1];
      }
      return output;
    }
  }

  return value;
}

export function scrubSentryValue(value: unknown, key = "", depth = 0): unknown {
  if (depth > 8) return SENTRY_REDACTED;
  if (key && shouldRedactKey(key)) return SENTRY_REDACTED;
  if (typeof value === "string") return scrubString(value);
  if (Array.isArray(value)) {
    return value.map((item) => scrubSentryValue(item, "", depth + 1));
  }
  if (value instanceof Error) {
    const errorRecord: Record<string, unknown> = {
      name: value.name,
      message: value.message,
    };
    if (value.stack) errorRecord.stack = value.stack;
    if ("cause" in value) errorRecord.cause = (value as Error & { cause?: unknown }).cause;
    if ("errors" in value) errorRecord.errors = (value as AggregateError).errors;
    Object.assign(errorRecord, value);
    return scrubSentryValue(errorRecord, "", depth + 1);
  }
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value as Record<string, unknown>)) {
      const normalizedValue =
        childKey.toLowerCase() === "rawheaders"
          ? normalizeHeaderCollection(childValue, true)
          : childKey.toLowerCase().endsWith("headers")
            ? normalizeHeaderCollection(childValue)
            : childValue;
      output[childKey] = scrubSentryValue(normalizedValue, childKey, depth + 1);
    }
    return output;
  }
  return value;
}

export function scrubSentryEvent<T>(event: T): T {
  return scrubSentryValue(event) as T;
}

export function sentryCspConnectSrc(dsn: unknown): string[] {
  const origin = sentryIngestOrigin(dsn);
  return origin ? [origin] : [];
}
