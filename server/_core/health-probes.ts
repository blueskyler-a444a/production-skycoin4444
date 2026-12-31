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
  if (typeof value !== "string") return false;
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2}):(\\d{2})(?:\\.\\d{1,9})?(Z|[+-]\\d{2}:\\d{2})$/.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, zone] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > maxDay) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (zone !== "Z") {
    const offset = /[+-](\\d{2}):(\\d{2})$/.exec(zone);
    if (!offset || Number(offset[1]) > 23 || Number(offset[2]) > 59) return false;
  }
  return !Number.isNaN(Date.parse(value));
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
