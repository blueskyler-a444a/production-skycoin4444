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
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/.exec(value);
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
    const offset = /[+-](\d{2}):(\d{2})$/.exec(zone);
    if (!offset || Number(offset[1]) > 23 || Number(offset[2]) > 59) return false;
  }
  return !Number.isNaN(Date.parse(value));
}


export const READY_PROBE_TIMEOUT_MS = 3_000;

export function withProbeTimeout<T>(operation: Promise<T>, timeoutMs = READY_PROBE_TIMEOUT_MS): Promise<T> {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    return Promise.reject(new Error("Health probe timeout must be a positive safe integer"));
  }
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      settled = true;
      reject(new Error("Health probe timed out"));
    }, timeoutMs);
    operation.then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}


export async function runReadinessProbe<T>(
  acquire: () => Promise<T | null | undefined>,
  ping: (dependency: T) => Promise<unknown>,
  timeoutMs = READY_PROBE_TIMEOUT_MS,
): Promise<void> {
  await withProbeTimeout((async () => {
    const dependency = await acquire();
    if (dependency == null) throw new Error("Readiness dependency unavailable");
    await ping(dependency);
  })(), timeoutMs);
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
