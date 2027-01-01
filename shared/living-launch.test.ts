import { describe, expect, it } from "vitest";
import { activationFunnel, agentWorkFeed, firstSixtySeconds, hopeBrief, hopeNextBestAction, karmaCelebration, launchAudit, livingFayettevilleMap, LAUNCH_GUARDRAILS } from "./living-launch";
const p = { name: "Skyler", city: "Fayetteville", interests: ["chess"], goal: "build good things", reducedMotion: false, largeText: false };
describe("living launch", () => {
  it("first 60 seconds ends at 60 with personalization", () => {
    const b = firstSixtySeconds(p);
    expect(b[0].title).toContain("Skyler");
    expect(b[b.length - 1].atSecond).toBe(60);
  });
  it("reduced motion removes cinematic motion", () => {
    expect(firstSixtySeconds({ ...p, reducedMotion: true }).every((x) => x.motion !== "cinematic")).toBe(true);
    expect(karmaCelebration(5, true).animation).toBe("fade");
  });
  it("HOPE brief and next action are personal", () => {
    expect(hopeBrief(p).greeting).toContain("Skyler");
    expect(hopeNextBestAction(p).area).toBe("SkyGaming");
  });
  it("map and agents are disclosed simulation", () => {
    expect(livingFayettevilleMap().every((m) => m.simulated)).toBe(true);
    expect(agentWorkFeed().every((a) => a.disclosure === "(AI agent)")).toBe(true);
  });
  it("funnel and audit", () => {
    const f = activationFunnel(firstSixtySeconds(p).map((b) => ({ step: b.id, atSecond: b.atSecond })));
    expect(f.completionPct).toBe(100);
    expect(f.withinSixtySeconds).toBe(true);
    expect(launchAudit()).toEqual([]);
    expect(LAUNCH_GUARDRAILS.gambling).toBe(false);
  });
});
