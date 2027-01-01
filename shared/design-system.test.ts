import { describe, expect, it } from "vitest";
import { contrastRatio, hopeNextBestAction, NAVIGATION, SKY_TOKENS, TEXT_CONTRAST_PAIRS } from "./design-system";

describe("design system", () => {
  it("all text color pairs meet WCAG AA contrast (>= 4.5)", () => {
    for (const [name, fg, bg] of TEXT_CONTRAST_PAIRS) {
      expect(contrastRatio(fg, bg), name).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 0);
  });

  it("touch targets and type scale are mobile-first accessible", () => {
    expect(SKY_TOKENS.touchTargetMinPx).toBeGreaterThanOrEqual(44);
    expect(parseFloat(SKY_TOKENS.type.body)).toBeGreaterThanOrEqual(1);
    expect(SKY_TOKENS.motion.respectReducedMotion).toBe(true);
  });

  it("navigation: shop front door, five hubs, distinct rooms", () => {
    expect(NAVIGATION[0]!.id).toBe("shop");
    expect(NAVIGATION.filter((n) => n.kind === "hub")).toHaveLength(5);
    expect(NAVIGATION.filter((n) => n.kind === "room").map((n) => n.id))
      .toEqual(["social", "sky-school", "charity", "governance"]);
  });

  it("HOPE next best action prioritizes approvals, identity, cart, streak, quests", () => {
    const base = { questsRemaining: 2, pendingApprovals: 0, streakAtRisk: false, hasPersonhood: true, cartItems: 0 };
    expect(hopeNextBestAction({ ...base, pendingApprovals: 1 }).destination).toBe("agents");
    expect(hopeNextBestAction({ ...base, hasPersonhood: false }).destination).toBe("identity");
    expect(hopeNextBestAction({ ...base, cartItems: 2 }).destination).toBe("shop");
    expect(hopeNextBestAction({ ...base, streakAtRisk: true }).destination).toBe("rewards");
    expect(hopeNextBestAction(base).destination).toBe("rewards");
    expect(hopeNextBestAction({ ...base, questsRemaining: 0 }).destination).toBe("shop");
  });
});
