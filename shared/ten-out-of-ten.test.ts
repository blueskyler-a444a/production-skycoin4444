import { describe, expect, it } from "vitest";
import {
  CREATOR_FLYWHEEL,
  DAILY_LOOP,
  ECONOMY_CIRCULATION,
  ENGINEERING_EXCELLENCE,
  FEEDBACK_ENGINE,
  FIRST_60_SECONDS,
  LOCAL_ROOTS,
  PERFORMANCE_BUDGETS,
  SIGNATURE_TRIO,
  TRUST_LABELS,
  WEEKLY_SCORECARD,
  tenOutOfTenAudit,
  trustSurfaceCheck,
  uiStateAudit,
  validateExperiment,
} from "./ten-out-of-ten";

describe("10/10 execution plan", () => {
  it("first 60 seconds + signature trio + daily loop defined", () => {
    expect(FIRST_60_SECONDS.length).toBeGreaterThanOrEqual(5);
    for (const m of FIRST_60_SECONDS) {
      expect(m.target.length).toBeGreaterThan(3);
      expect(m.measuredHow.length).toBeGreaterThan(10);
    }
    expect(SIGNATURE_TRIO.map((s) => s.id)).toEqual(["hope", "community-chat", "sky-school"]);
    expect(DAILY_LOOP.join(" ")).toContain("Grace-day streak");
  });

  it("budgets, UI states, trust surface enforced", () => {
    expect(PERFORMANCE_BUDGETS.map((b) => b.id)).toEqual(
      expect.arrayContaining(["lcp", "inp", "cls", "api-p95", "a11y"]),
    );
    expect(uiStateAudit({ shop: ["loading", "empty", "error-with-recovery", "success"] })).toEqual([]);
    expect(uiStateAudit({ shop: ["success"] }).length).toBe(3);
    expect(TRUST_LABELS).toEqual(["live", "beta", "simulation", "unavailable"]);
    expect(
      trustSurfaceCheck({ label: "simulation", agentDisclosed: true, receiptIssued: true, appealPath: true }),
    ).toEqual([]);
    expect(
      trustSurfaceCheck({ label: "live", agentDisclosed: false, receiptIssued: false, appealPath: false }).length,
    ).toBe(3);
  });

  it("economy, flywheel, local, feedback, scorecard, engineering", () => {
    expect(ECONOMY_CIRCULATION.guardrails.join(" ")).toContain("simulated credits");
    expect(CREATOR_FLYWHEEL.length).toBeGreaterThanOrEqual(4);
    expect(LOCAL_ROOTS.join(" ")).toContain("Fayetteville");
    expect(FEEDBACK_ENGINE.experiments).toContain("consent");
    expect(
      validateExperiment({
        id: "e1",
        hypothesis: "h",
        successMetric: "activation",
        guardrailMetric: "error rate",
        consentRequired: true,
        darkPattern: false,
      }),
    ).toEqual([]);
    expect(
      validateExperiment({
        id: "e2",
        hypothesis: "h",
        successMetric: "s",
        guardrailMetric: "g",
        consentRequired: false,
        darkPattern: true,
      }).length,
    ).toBe(2);
    expect(WEEKLY_SCORECARD.length).toBeGreaterThanOrEqual(8);
    expect(ENGINEERING_EXCELLENCE.join(" ")).toContain("Skyler merges");
    expect(tenOutOfTenAudit().honestStatus).toContain("nothing deployed");
  });
});
