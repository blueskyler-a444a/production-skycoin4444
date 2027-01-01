import { describe, expect, it } from "vitest";
import {
  agentAwayReport,
  dailyQuests,
  hopeBriefAudit,
  hopeDailyBrief,
  livingLaunchDay,
  validateAgentAction,
  HOPE_BRIEF_GUARDRAILS,
} from "./hope-brief";

describe("hope daily brief", () => {
  it("personalizes greeting, goal, quests, next action", () => {
    const b = hopeDailyBrief({ name: "Skyler", city: "Fayetteville", goal: "launch staging", hour: 8, daySeed: 2 });
    expect(b.greeting).toContain("Skyler");
    expect(b.goalLine).toContain("launch staging");
    expect(b.quests).toHaveLength(3);
    expect(b.nextBestAction.label).toBe(b.quests[0].title);
    expect(b.trustLabel).toBe("simulation");
  });
  it("voice rotates across days, never robotic repeat", () => {
    const openers = new Set([1, 2, 3, 4, 5].map((s) => hopeDailyBrief({ daySeed: s }).opener));
    expect(openers.size).toBeGreaterThanOrEqual(4);
  });
  it("grace-day streak never punishes", () => {
    const b = hopeDailyBrief({ streakDays: 6, graceDayAvailable: true });
    expect(b.streakLine).toContain("grace");
    expect(b.streakLine.toLowerCase()).toContain("no punishment");
  });
  it("interest-boosted quests surface first", () => {
    const q = dailyQuests({ interests: ["chess"], daySeed: 1 });
    expect(q[0].title.toLowerCase()).toContain("chess");
  });
});

describe("agent away-report", () => {
  it("discloses every agent, receipts everything, respects cap", () => {
    const r = agentAwayReport({ daySeed: 3, dailyCapCredits: 500 });
    expect(r.entries.every((e) => e.agent.includes("(AI agent)"))).toBe(true);
    expect(r.entries.every((e) => e.receiptId.startsWith("rcpt_"))).toBe(true);
    expect(r.totals.capRespected).toBe(true);
    expect(r.approvalsNeeded.every((a) => a.critical)).toBe(true);
  });
  it("kill switch halts earning and approvals", () => {
    const r = agentAwayReport({ killSwitchOn: true });
    expect(r.totals.earnedCredits).toBe(0);
    expect(r.approvalsNeeded).toHaveLength(0);
    expect(r.headline).toContain("paused");
  });
  it("autonomy policy: routine passes, critical/over-cap/mainnet blocked", () => {
    expect(validateAgentAction({ credits: 10, dailyCapCredits: 500 })).toEqual([]);
    expect(validateAgentAction({ credits: 9999, dailyCapCredits: 500 }).length).toBeGreaterThan(0);
    expect(validateAgentAction({ credits: 0, dailyCapCredits: 500, critical: true }).length).toBeGreaterThan(0);
    expect(validateAgentAction({ credits: 0, dailyCapCredits: 500, critical: true, humanApproved: true })).toEqual([]);
    expect(validateAgentAction({ credits: 0, dailyCapCredits: 500, mainnet: true }).length).toBeGreaterThan(0);
    expect(validateAgentAction({ credits: 0, dailyCapCredits: 500, realMoney: true }).length).toBeGreaterThan(0);
  });
});

describe("living launch day", () => {
  it("combines brief + away-report in a 60-second timeline", () => {
    const d = livingLaunchDay({ name: "Skyler", daySeed: 4 });
    expect(d.timeline).toHaveLength(5);
    expect(d.timeline[4].at).toBe("1:00");
    expect(d.guardrails).toEqual(HOPE_BRIEF_GUARDRAILS);
    expect(d.guardrails.gambling).toBe(false);
    expect(d.guardrails.mainnet).toBe(false);
  });
  it("audit is clean", () => {
    expect(hopeBriefAudit()).toEqual([]);
  });
});
