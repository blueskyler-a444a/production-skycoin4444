import { log } from "./structured-log";
import {
  parseSentryDsn,
  resolveConfiguredSentryDsn,
  scrubSentryEvent,
  type ParsedSentryDsn,
} from "../../shared/sentry";

type SentryNode = typeof import("@sentry/node");

let initialized = false;
let sentryModule: SentryNode | null = null;

export function getServerSentryDsn(
  env: NodeJS.ProcessEnv = process.env,
): ParsedSentryDsn | null {
  return resolveConfiguredSentryDsn(env.SENTRY_DSN);
}

export function isServerSentryEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return initialized && Boolean(getServerSentryDsn(env));
}

export async function initServerSentry(
  env: NodeJS.ProcessEnv = process.env,
): Promise<boolean> {
  const parsed = getServerSentryDsn(env);
  if (!parsed) {
    if (typeof env.SENTRY_DSN === "string" && env.SENTRY_DSN.trim()) {
      log("warn", "sentry.dsn_invalid", { hint: "SENTRY_DSN is set but is not a valid Sentry DSN" });
    }
    initialized = false;
    sentryModule = null;
    return false;
  }

  const sentry = await import("@sentry/node");
  sentry.init({
    dsn: parsed.dsn,
    enabled: true,
    tracesSampleRate: 0,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
    environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV || "production",
    beforeSend(event) {
      return scrubSentryEvent(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return scrubSentryEvent(breadcrumb);
    },
  });
  sentryModule = sentry;
  initialized = true;
  log("info", "sentry.server_enabled", { ingestOrigin: parsed.ingestOrigin });
  return true;
}

export function captureServerException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  if (!initialized || !sentryModule) return;
  sentryModule.withScope((scope) => {
    if (context) {
      scope.setExtras(scrubSentryEvent(context) as Record<string, unknown>);
    }
    sentryModule?.captureException(error);
  });
}

export function resetServerSentryForTests(): void {
  initialized = false;
  sentryModule = null;
}

export function serverSentryWouldInit(dsn: unknown): boolean {
  return parseSentryDsn(dsn) !== null;
}
