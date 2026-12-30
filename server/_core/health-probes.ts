export function liveProbeBody(now = new Date()) {
  return { status: "live" as const, timestamp: now.toISOString() };
}

export function readySuccessBody(now = new Date()) {
  return {
    status: "ready" as const,
    database: "healthy" as const,
    timestamp: now.toISOString(),
  };
}

export function readyFailureBody(
  database: "unavailable" | "degraded",
  now = new Date(),
) {
  return {
    status: "not_ready" as const,
    database,
    timestamp: now.toISOString(),
  };
}

export function isIsoTimestamp(value: unknown): boolean {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

export const PROBE_CACHE_CONTROL = "no-store";

let shuttingDown = false;

export function beginShutdown(): void {
  shuttingDown = true;
}

export function isShuttingDown(): boolean {
  return shuttingDown;
}

export function resetShutdownStateForTests(): void {
  shuttingDown = false;
}
