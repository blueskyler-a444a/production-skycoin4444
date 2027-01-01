import { describe, expect, it } from "vitest";
import {
  ambientMode,
  charityMatching,
  chessCoach,
  companions,
  creatorFlywheel,
  crossAreaCombos,
  digitalTwinNegotiation,
  forgetCompanionMemory,
  livingUpgradesAudit,
  livingUpgradesBundle,
  localQuests,
  microDelights,
  teachCompanion,
} from "./living-upgrades";

describe("companions", () => {
  it("memory only with consent, secrets never, forget works", () => {
    const off = companions({ memoryConsent: false, taught: ["likes chess"] });
    expect(off.every((c) => c.memories.length === 0)).toBe(true);
    expect(off.every((c) => c.agent.includes("(AI agent)"))).toBe(true);
    const on = companions({ memoryConsent: true })[0];
    const taught = teachCompanion(on, "prefers morning briefs");
    expect(taught.ok).toBe(true);
    expect(forgetCompanionMemory(taught.companion).memories).toEqual([]);
    expect(teachCompanion(on, "my seed phrase is ...").ok).toBe(false);
  });
});

describe("digital twin", () => {
  it("approval-gated by default, held/approved honored", () => {
    expect(digitalTwinNegotiation({}).status).toBe("needs_approval");
    expect(digitalTwinNegotiation({ humanApproved: true }).status).toBe("approved");
    expect(digitalTwinNegotiation({ held: true }).status).toBe("held");
    expect(digitalTwinNegotiation({}).twin).toContain("(AI agent)");
  });
});

describe("ambient, combos, delights", () => {
  it("ambient respects reduced motion and time phase", () => {
    expect(ambientMode({ hour: 20 }).phase).toBe("golden hour");
    expect(ambientMode({ reducedMotion: true }).motion).toContain("reduced");
  });
  it("combos and local quests offer three, delights rotate", () => {
    expect(crossAreaCombos(2)).toHaveLength(3);
    expect(localQuests(2)).toHaveLength(3);
    expect(localQuests(2).every((q) => q.trustLabel === "simulation")).toBe(true);
    expect(microDelights(1)).not.toEqual(microDelights(2));
  });
});

describe("flywheel, charity, chess", () => {
  it("flywheel split sums, charity match caps, coach disclosed", () => {
    const f = creatorFlywheel({ utilityCreditsEarned: 101 });
    const s = f.stats.split;
    expect(s.creator + s.treasury + s.charity).toBe(101);
    const m = charityMatching({ giveCredits: 500, matchCapCredits: 100, poolRemaining: 60 });
    expect(m.matchCredits).toBe(60);
    expect(m.totalToCharity).toBe(560);
    expect(chessCoach({ rating: 900 }).puzzle.difficulty).toBe("gentle");
    expect(chessCoach({ lastResult: "loss" }).feedback).toContain("kindly");
  });
  it("bundle + audit clean, guardrails ethical", () => {
    const b = livingUpgradesBundle({ daySeed: 3, memoryConsent: true });
    expect(b.guardrails.darkPatterns).toBe(false);
    expect(b.guardrails.fakeEngagement).toBe(false);
    expect(b.digitalTwin.status).toBe("needs_approval");
    expect(livingUpgradesAudit()).toEqual([]);
  });
});
