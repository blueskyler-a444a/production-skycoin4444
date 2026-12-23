import { describe, expect, it } from "vitest";
import {
  isIsoTimestamp,
  liveProbeBody,
  PROBE_CACHE_CONTROL,
  readyFailureBody,
  readySuccessBody,
} from "./health-probes";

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

  it.each(["", "not-a-date", 12, null, undefined])("rejects non ISO timestamps %#", (value) => {
    expect(isIsoTimestamp(value)).toBe(false);
  });
});
