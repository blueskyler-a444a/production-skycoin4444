import { describe, expect, it } from "vitest";
import { aiTutorPlan, asiaLanguageAudit, exchangeBalance, matchScore, NAME_CANDIDATES } from "./asia-language";

const a = { pseudonym: "sky", native: "en" as const, learning: "zh-Hans" as const, level: "beginner" as const, interests: ["chess", "ai"], offerMinutes: 15, wantMinutes: 15 };
const b = { pseudonym: "mei", native: "zh-Hans" as const, learning: "en" as const, level: "intermediate" as const, interests: ["ai", "food"], offerMinutes: 15, wantMinutes: 15 };

describe("asia language exchange", () => {
  it("balances 50/50 exchange and scores matches", () => {
    expect(exchangeBalance(a, b)).toBe(1);
    expect(matchScore(a, b)).toBeGreaterThan(70);
    expect(matchScore(a, a)).toBe(0);
  });
  it("tutor plan is disclosed, capped, no outcome promises", () => {
    const plan = aiTutorPlan("zh-Hans", "beginner", 500);
    expect(plan.dailyMinutes).toBe(60);
    expect(plan.focus).toContain("tones");
    expect(plan.guardrails.join(" ")).toMatch(/disclosed as AI/);
    expect(plan.guardrails.join(" ")).toMatch(/No guaranteed/);
  });
  it("name research stays gated, audit clean", () => {
    expect(NAME_CANDIDATES.length).toBeGreaterThanOrEqual(3);
    expect(asiaLanguageAudit()).toEqual([]);
  });
});
