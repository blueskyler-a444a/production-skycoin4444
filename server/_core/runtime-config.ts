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

export function productionCspConnectSrc(env: NodeJS.ProcessEnv = process.env): string[] {
  return ["'self'", "https:", "wss:", "ws:", ...runtimeSentryCspOrigins(env)];
}
