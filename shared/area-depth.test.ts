import { describe, expect, it } from "vitest";
import { AREA_DEPTH, areasByWave, depthAudit, permissionCheck } from "./area-depth";

describe("all 32 areas complete-product depth", () => {
  it("32 areas, waves, every depth field present, honest status", () => {
    expect(AREA_DEPTH).toHaveLength(32);
    expect(new Set(AREA_DEPTH.map((a) => a.id)).size).toBe(32);
    const audit = depthAudit();
    expect(audit.completeDepth).toBe(32);
    expect(audit.missing).toEqual([]);
    expect(audit.honestStatus).toContain("only after Skyler merges");
    for (const a of AREA_DEPTH) {
      expect(a.workflow.length).toBeGreaterThan(10);
      expect(a.permissions.length).toBeGreaterThan(5);
      expect(a.notifications.length).toBeGreaterThan(5);
      expect(a.mobile.length).toBeGreaterThan(5);
      expect(a.qualityMetric.length).toBeGreaterThan(5);
      expect(a.definitionOfDone).toContain("staging verification");
      expect(a.status.deployed).toContain("no");
    }
  });
  it("signature trio + shop/identity/money/agents in wave 1", () => {
    const w1 = areasByWave(1).map((a) => a.id);
    for (const id of ["hope", "social", "messaging", "sky-school", "shop", "identity", "money", "agents"]) {
      expect(w1).toContain(id);
    }
  });
  it("permissions enforced by role; agents/kids constrained", () => {
    expect(permissionCheck({ role: "creator", action: "go-live" }).allowed).toBe(true);
    expect(permissionCheck({ role: "member", action: "feature-flags" }).allowed).toBe(false);
    expect(permissionCheck({ role: "agent", action: "moderate" }).allowed).toBe(false);
    expect(permissionCheck({ role: "kid", action: "chat" }).allowed).toBe(false);
    expect(permissionCheck({ role: "operator", action: "audit" }).allowed).toBe(true);
  });
});
