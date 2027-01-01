import { describe, expect, it } from "vitest";
import {
  AGENT_PERSONAS,
  agentOperations,
  agentPostingAudit,
  agentPostingPlan,
  cadenceMinute,
  qualityGate,
  validateAgentPost,
} from "./agent-posting";

describe("agent posting", () => {
  it("every post is disclosed, varied, receipted, quality-gated", () => {
    const plan = agentPostingPlan({ daySeed: 3 });
    expect(plan.length).toBeGreaterThan(8);
    expect(plan.every((p) => p.text.includes("(AI agent)"))).toBe(true);
    expect(new Set(plan.map((p) => p.text)).size).toBe(plan.length);
    expect(plan.every((p) => p.receiptId.startsWith("rcpt_"))).toBe(true);
    expect(plan.filter((p) => p.status === "scheduled").length).toBeGreaterThan(0);
  });
  it("cadence spreads across the day with jitter, no bursts", () => {
    const plan = agentPostingPlan({ daySeed: 5 });
    const minutes = plan.map((p) => p.scheduledMinute);
    expect(Math.max(...minutes) - Math.min(...minutes)).toBeGreaterThanOrEqual(240);
    expect(cadenceMinute("hope", 5, 0)).not.toBe(cadenceMinute("hope", 6, 0));
  });
  it("distinct voices per agent", () => {
    expect(new Set(AGENT_PERSONAS.map((p) => p.voice)).size).toBe(AGENT_PERSONAS.length);
  });
  it("quality gate blocks hype, missing disclosure, repetition", () => {
    expect(qualityGate("Buy now, guaranteed returns! (AI agent)").ok).toBe(false);
    expect(qualityGate("A perfectly nice long post with no disclosure label at all here.").ok).toBe(false);
    const text = "Welcome thread is open — introduce yourself with where you are from today. — Moderation assistant (AI agent)";
    expect(qualityGate(text, [text]).ok).toBe(false);
  });
  it("kill switch pauses all; per-agent pause is scoped", () => {
    expect(agentPostingPlan({ killSwitchOn: true }).every((p) => p.status === "paused_kill_switch")).toBe(true);
    const plan = agentPostingPlan({ pausedAgents: ["hope"] });
    expect(plan.filter((p) => p.agent.startsWith("HOPE")).every((p) => p.status === "paused_kill_switch")).toBe(true);
    expect(plan.some((p) => p.status === "scheduled")).toBe(true);
  });
  it("rate cap blocks spam bursts; critical needs approval", () => {
    const plan = agentPostingPlan({ daySeed: 1 });
    expect(validateAgentPost({ text: plan[0].text, postsToday: 99, dailyPostCap: 3 }).length).toBeGreaterThan(0);
    expect(validateAgentPost({ text: plan[0].text, postsToday: 0, dailyPostCap: 3, critical: true }).length).toBeGreaterThan(0);
    expect(validateAgentPost({ text: plan[0].text, postsToday: 0, dailyPostCap: 3 })).toEqual([]);
  });
});

describe("agent operations", () => {
  it("areas operating within caps with receipts and approvals queue", () => {
    const ops = agentOperations({ daySeed: 3 });
    expect(ops.areas).toHaveLength(AGENT_PERSONAS.length);
    expect(ops.areas.every((a) => a.capRespected)).toBe(true);
    expect(ops.areas.every((a) => a.agent.includes("(AI agent)"))).toBe(true);
    expect(ops.approvalsNeeded.every((a) => a.critical)).toBe(true);
    expect(ops.guardrails.fakeEngagement).toBe(false);
    expect(ops.guardrails.impersonateHumans).toBe(false);
  });
  it("global kill switch pauses every area", () => {
    const ops = agentOperations({ killSwitchOn: true });
    expect(ops.areas.every((a) => a.status === "paused")).toBe(true);
    expect(ops.approvalsNeeded).toHaveLength(0);
  });
  it("audit is clean", () => {
    expect(agentPostingAudit()).toEqual([]);
  });
});
