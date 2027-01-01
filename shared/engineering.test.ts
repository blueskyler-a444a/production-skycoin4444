import { describe, expect, it } from "vitest";
import {
  ENGINEERING_PHASES,
  FIRST_30_60_DAYS,
  RELEASE_CHECKLIST,
  SHARED_PLATFORM_SERVICES,
  SUCCESS_METRICS,
  WORKSTREAMS,
  metricsReport,
  phaseGate,
  releaseReadiness,
  workstreamDeliverable,
} from "./engineering";

describe("engineering strategy artifacts", () => {
  it("5 phases, 15 workstreams, finance restricted", () => {
    expect(ENGINEERING_PHASES).toHaveLength(5);
    expect(WORKSTREAMS).toHaveLength(15);
    expect(workstreamDeliverable("Digital Assets/Web3 (restricted)").restricted).toBe(true);
    expect(workstreamDeliverable("SkyChat").requiredArtifacts).toContain("reviewable PR (no self-merge)");
  });
  it("release readiness requires every checklist item incl. Skyler approval", () => {
    const partial = releaseReadiness("SkyChat", { frontend: true, backend: true });
    expect(partial.ready).toBe(false);
    expect(partial.missing).toContain("production approval (Skyler)");
    const full = Object.fromEntries(RELEASE_CHECKLIST.map((i) => [i, true]));
    expect(releaseReadiness("SkyChat", full).ready).toBe(true);
  });
  it("metrics table covers the required ten with guardrails", () => {
    expect(SUCCESS_METRICS).toHaveLength(10);
    const report = metricsReport({ WAU: 120 });
    expect(report.find((m) => m.metric === "WAU")!.status).toBe("measured");
    expect(report.find((m) => m.metric === "Uptime")!.status).toBe("not yet instrumented");
  });
  it("phase gate and 30-60 day plan", () => {
    expect(phaseGate(1, [true, true]).canAdvance).toBe(true);
    expect(phaseGate(1, [true, false]).canAdvance).toBe(false);
    expect(phaseGate(5, [true]).note).toContain("restricted");
    expect(FIRST_30_60_DAYS[0]!.focus.join(" ")).toContain("messaging");
    expect(SHARED_PLATFORM_SERVICES.length).toBeGreaterThanOrEqual(10);
  });
});
