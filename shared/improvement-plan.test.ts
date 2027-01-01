import { describe, expect, it } from "vitest";
import {
  IMPROVEMENT_PRIORITIES,
  baselineReport,
  circulationMetrics,
  creatorFlywheel,
  dailyLoop,
  definitionOfDone,
  feedbackDigest,
  localRoots,
  onboardingProgress,
  trioReadiness,
  trustSurface,
  waitlistStats,
  type AreaDepth,
} from "./improvement-plan";

const depth = (area: string, over: Partial<AreaDepth> = {}): AreaDepth => ({
  area, workflow: true, backend: true, permissions: true, notifications: true,
  mobile: true, measurableQuality: true, tests: true, docs: true, ...over,
});

describe("improvement plan", () => {
  it("10 priorities in order; depth gate and trio focus", () => {
    expect(IMPROVEMENT_PRIORITIES).toHaveLength(10);
    expect(definitionOfDone(depth("HOPE AI")).done).toBe(true);
    expect(definitionOfDone(depth("HOPE AI", { mobile: false })).missing).toEqual(["mobile"]);
    const trio = trioReadiness([depth("HOPE AI"), depth("SkyCommunity+SkyChat", { backend: false, tests: false }), depth("SkySchool")]);
    expect(trio.allDone).toBe(false);
    expect(trio.nextFocus).toBe("SkyCommunity+SkyChat");
  });
  it("onboarding gives value before account; daily loop complete state", () => {
    const progress = onboardingProgress(["greet", "interests", "first-quest"]);
    expect(progress.valueBeforeAccount).toBe(true);
    expect(progress.nextStep!.id).toBe("identity");
    const loop = dailyLoop({
      name: "Skyler",
      quests: [{ title: "Learn", done: true }, { title: "Give", done: true }, { title: "Connect", done: true }],
      streak: 5, graceDays: 1,
      agentAwayReport: [{ agent: "Curator", summary: "reviewed 2 listings" }],
      coopPct: 80,
    });
    expect(loop.complete).toBe(true);
    expect(loop.awayReport[0]!.label).toContain("(AI agent)");
    expect(loop.streakProtected).toBe(true);
  });
  it("trust surface labels simulation and warns on ledger failure", () => {
    const trust = trustSurface({ personhoodVerified: true, ledgerValid: false, rarityTransparent: true, appealsOpen: 2, deployed: true, operational: true, simulated: true });
    expect(trust.label).toBe("simulation");
    expect(trust.warnings.join(" ")).toContain("ledger");
  });
  it("circulation, local roots, creator flywheel", () => {
    const circ = circulationMetrics({ issued: 1000, circulating: 700, treasury: 200, burned: 100, charity: 50, utilityVolume: 1400, activeUsers: 70 });
    expect(circ.reconciles).toBe(true);
    expect(circ.velocity).toBe(2);
    expect(localRoots({ city: "Fayetteville", localSellers: 12, localEvents: 4, localMembers: 80, totalMembers: 100 }).localSharePct).toBe(80);
    expect(creatorFlywheel({ creators: 10, listings: 50, fulfilledOrders: 40, students: 100, repeatBuyers: 30, buyers: 60 }).repeatBuyerPct).toBe(50);
  });
  it("baselines unmeasured labeled; feedback digest weekly", () => {
    const report = baselineReport({ lcpMs: 1800, uptimePct: 99.95 });
    expect(report.measuredCount).toBe(2);
    expect(report.rows.find((r) => r.metric === "CLS")!.status).toBe("baseline not measured");
    const digest = feedbackDigest([
      { id: "1", source: "founding-member", theme: "messaging", severity: "high", at: 100 },
      { id: "2", source: "in-app", theme: "messaging", severity: "low", at: 101 },
      { id: "3", source: "waitlist", theme: "old", severity: "low", at: 1 },
    ], 50);
    expect(digest.totalThisWeek).toBe(2);
    expect(digest.topThemes[0]).toEqual({ theme: "messaging", count: 2 });
    expect(waitlistStats({ signups: 100, invited: 50, activated: 25 }).activationPct).toBe(50);
  });
});
