import {
  resolveConfiguredSentryDsn,
  sentryIngestOrigin,
} from "../../shared/sentry";

export function publicRuntimeConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = resolveConfiguredSentryDsn(env.SENTRY_DSN, env.VITE_SENTRY_DSN);
  return {
    sentryEnabled: Boolean(parsed),
    sentryIngestOrigin: parsed?.ingestOrigin ?? null,
  };
}

export function runtimeSentryDsnForHtml(env: NodeJS.ProcessEnv = process.env): string | null {
  return resolveConfiguredSentryDsn(env.SENTRY_DSN, env.VITE_SENTRY_DSN)?.dsn ?? null;
}

export function runtimeSentryCspOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const origin = sentryIngestOrigin(env.SENTRY_DSN) ?? sentryIngestOrigin(env.VITE_SENTRY_DSN);
  return origin ? [origin] : [];
}

/**
 * Named extra connect-src origins from CSP_CONNECT_ORIGINS (comma-separated).
 * Only exact https:/wss: origins are accepted: no wildcards, paths, queries,
 * credentials, or bare schemes. Invalid entries are dropped, never widened.
 * Example: CSP_CONNECT_ORIGINS=https://forge.example.com,wss://realtime.example.com
 */
export function configuredCspConnectOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const origins: string[] = [];
  for (const raw of (env.CSP_CONNECT_ORIGINS ?? "").split(",")) {
    const entry = raw.trim();
    if (!entry || entry.includes("*")) continue;
    let url: URL;
    try { url = new URL(entry); } catch { continue; }
    if (url.protocol !== "https:" && url.protocol !== "wss:") continue;
    if (url.username || url.password || url.search || url.hash) continue;
    if (url.pathname !== "/" && url.pathname !== "") continue;
    if (!origins.includes(url.origin)) origins.push(url.origin);
  }
  return origins;
}

/**
 * Tightened production connect-src: same-origin (covers tRPC + same-host
 * WebSocket), the Sentry ingest origin when configured, and any named
 * origins the operator explicitly allowlists. No bare https:/wss:/ws:.
 */
export function productionCspConnectSrc(env: NodeJS.ProcessEnv = process.env): string[] {
  return [...new Set(["'self'", ...runtimeSentryCspOrigins(env), ...configuredCspConnectOrigins(env)])];
}
