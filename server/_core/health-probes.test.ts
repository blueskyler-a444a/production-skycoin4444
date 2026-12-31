import { describe, expect, it, vi } from "vitest";
import {
  isIsoTimestamp,
  liveProbeBody,
  PROBE_CACHE_CONTROL,
  readyFailureBody,
  readySuccessBody,
  beginShutdown,
  isShuttingDown,
  resetShutdownStateForTests,
  withProbeTimeout,
  READY_PROBE_TIMEOUT_MS,
  runReadinessProbe,
} from "./health-probes";


describe("bounded readiness probe execution", () => {
  it("uses a short default timeout", () => {
    expect(READY_PROBE_TIMEOUT_MS).toBe(3_000);
  });
  it("returns the database result when it completes before the deadline", async () => {
    vi.useFakeTimers();
    try {
      const operation = new Promise<string>((resolve) => setTimeout(() => resolve("healthy"), 100));
      const result = withProbeTimeout(operation, 1_000);
      await vi.advanceTimersByTimeAsync(100);
      await expect(result).resolves.toBe("healthy");
    } finally { vi.useRealTimers(); }
  });
  it("rejects a stalled readiness check at the configured deadline", async () => {
    vi.useFakeTimers();
    try {
      const operation = new Promise<string>(() => {});
      const result = withProbeTimeout(operation, 250);
      const assertion = expect(result).rejects.toThrow("Health probe timed out");
      await vi.advanceTimersByTimeAsync(250);
      await assertion;
    } finally { vi.useRealTimers(); }
  });
  it("bounds a stalled database connection acquisition before the query starts", async () => {
    vi.useFakeTimers();
    try {
      const acquireConnection = vi.fn(() => new Promise<string>((resolve) => setTimeout(() => resolve("db"), 500)));
      const operation = (async () => {
        const db = await acquireConnection();
        return db;
      })();
      const result = withProbeTimeout(operation, 250);
      const assertion = expect(result).rejects.toThrow("Health probe timed out");
      await vi.advanceTimersByTimeAsync(250);
      await assertion;
      expect(acquireConnection).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(250);
    } finally { vi.useRealTimers(); }
  });

  it("rejects invalid timeout values", async () => {
    await expect(withProbeTimeout(Promise.resolve("ok"), 0)).rejects.toThrow(/positive safe integer/);
    await expect(withProbeTimeout(Promise.resolve("ok"), Number.POSITIVE_INFINITY)).rejects.toThrow(/positive safe integer/);
  });
});


describe("testable readiness dependency probe", () => {
  it("acquires the dependency and pings it before reporting ready", async () => {
    const dependency = { name: "database" };
    const acquire = vi.fn().mockResolvedValue(dependency);
    const ping = vi.fn().mockResolvedValue(undefined);
    await expect(runReadinessProbe(acquire, ping, 500)).resolves.toBeUndefined();
    expect(acquire).toHaveBeenCalledTimes(1);
    expect(ping).toHaveBeenCalledWith(dependency);
  });

  it("rejects when dependency acquisition returns no database", async () => {
    const ping = vi.fn();
    await expect(runReadinessProbe(async () => null, ping, 500)).rejects.toThrow(/dependency unavailable/);
    expect(ping).not.toHaveBeenCalled();
  });

  it("applies the same timeout to connection acquisition and the readiness ping", async () => {
    vi.useFakeTimers();
    try {
      const stalledAcquire = runReadinessProbe(
        () => new Promise<{ name: string }>(() => {}),
        async () => undefined,
        100,
      );
      const acquireAssertion = expect(stalledAcquire).rejects.toThrow("Health probe timed out");
      await vi.advanceTimersByTimeAsync(100);
      await acquireAssertion;

      const stalledPing = runReadinessProbe(
        async () => ({ name: "database" }),
        () => new Promise<void>(() => {}),
        200,
      );
      const pingAssertion = expect(stalledPing).rejects.toThrow("Health probe timed out");
      await vi.advanceTimersByTimeAsync(200);
      await pingAssertion;
    } finally { vi.useRealTimers(); }
  });
});

describe("health probe contracts", () => {
  it("builds a liveness payload with only status and timestamp", () => {
    const body = liveProbeBody(new Date("2026-12-23T00:00:00.000Z"));
    expect(body).toEqual({ status: "live", timestamp: "2026-12-23T00:00:00.000Z" });
    expect(Object.keys(body).sort()).toEqual(["status", "timestamp"]);
    expect(isIsoTimestamp(body.timestamp)).toBe(true);
  });

  it("builds a readiness success payload for a healthy database", () => {
    const body = readySuccessBody(new Date("2026-12-23T00:00:00.000Z"));
    expect(body).toEqual({
      status: "ready",
      database: "healthy",
      timestamp: "2026-12-23T00:00:00.000Z",
    });
  });

  it.each(["unavailable", "degraded"] as const)("builds a readiness failure payload for %s", (database) => {
    const body = readyFailureBody(database, new Date("2026-12-23T00:00:00.000Z"));
    expect(body.status).toBe("not_ready");
    expect(body.database).toBe(database);
    expect(isIsoTimestamp(body.timestamp)).toBe(true);
  });

  it("keeps probe responses uncached", () => {
    expect(PROBE_CACHE_CONTROL).toBe("no-store");
  });

  it("marks readiness draining once shutdown starts", () => {
    resetShutdownStateForTests();
    expect(isShuttingDown()).toBe(false);
    beginShutdown();
    expect(isShuttingDown()).toBe(true);
    resetShutdownStateForTests();
  });

  it.each([
    "2026-12-31T15:00:00Z",
    "2026-12-31T15:00:00.123456789Z",
    "2026-12-31T15:00:00+05:30",
  ])("accepts RFC3339 timestamps %s", (value) => {
    expect(isIsoTimestamp(value)).toBe(true);
  });

  it.each([
    "2026-12-31",
    "2026-02-30T15:00:00Z",
    "2026-12-31T25:00:00Z",
    "2026-12-31T15:61:00Z",
    "2026-12-31T15:00:61Z",
    "2026-12-31T15:00:00+24:00",
    "2026-12-31T15:00:00+05:99",
  ])("rejects malformed or impossible RFC3339 timestamps %s", (value) => {
    expect(isIsoTimestamp(value)).toBe(false);
  });

  it.each(["", "not-a-date", 12, null, undefined])("rejects non ISO timestamps %#", (value) => {
    expect(isIsoTimestamp(value)).toBe(false);
  });
});
