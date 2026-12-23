import {
  parseSentryDsn,
  resolveConfiguredSentryDsn,
  scrubSentryEvent,
} from "@shared/sentry";

let initialized = false;

function readMetaDsn(): string | null {
  if (typeof document === "undefined") return null;
  const meta = document.querySelector('meta[name="skycoin-runtime-sentry-dsn"]');
  const content = meta?.getAttribute("content")?.trim() ?? "";
  return content || null;
}

export function resolveClientSentryDsn(options?: {
  runtimeDsn?: string | null;
  viteDsn?: string | null;
}): string | null {
  return (
    resolveConfiguredSentryDsn(
      options?.runtimeDsn ?? readMetaDsn(),
      options?.viteDsn ?? (typeof import.meta !== "undefined" ? import.meta.env?.VITE_SENTRY_DSN : undefined),
    )?.dsn ?? null
  );
}

export async function initClientSentry(dsn = resolveClientSentryDsn()): Promise<boolean> {
  const parsed = parseSentryDsn(dsn);
  if (!parsed) {
    initialized = false;
    return false;
  }

  const Sentry = await import("@sentry/react");
  Sentry.init({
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
    beforeSend(event) {
      return scrubSentryEvent(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return scrubSentryEvent(breadcrumb);
    },
  });
  initialized = true;
  return true;
}

export async function captureClientException(error: unknown): Promise<void> {
  if (!initialized) return;
  const Sentry = await import("@sentry/react");
  Sentry.captureException(error);
}

export function resetClientSentryForTests(): void {
  initialized = false;
}
