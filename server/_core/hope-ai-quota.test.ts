import { describe, expect, it } from "vitest";
import { evaluateHopeAiDailyQuota } from "./hope-ai-quota";

const limits = { maxRequestsPerDay: 20, maxTokensPerDay: 50_000, maxTokensPerRequest: 4_096 };
const now = new Date("2026-12-31T18:30:00.000Z");

describe("HOPE AI daily quota policy", () => {
  it("allows requests within all configured limits", () => {
    expect(evaluateHopeAiDailyQuota({ requestsUsed: 2, tokensUsed: 100, requestedInputTokens: 50, requestedOutputTokens: 100, limits, now }))
      .toMatchObject({ allowed: true, reason: "allowed", requestsRemaining: 18, tokensRemaining: 49_900, resetAt: new Date("2027-01-01T00:00:00.000Z") });
  });
  it("denies when the daily request allowance is exhausted", () => {
    expect(evaluateHopeAiDailyQuota({ requestsUsed: 20, tokensUsed: 0, requestedInputTokens: 1, requestedOutputTokens: 1, limits, now }).reason)
      .toBe("daily_request_limit");
  });
  it("denies requests that exceed the daily token balance", () => {
    expect(evaluateHopeAiDailyQuota({ requestsUsed: 1, tokensUsed: 49_999, requestedInputTokens: 1, requestedOutputTokens: 1, limits, now }).reason)
      .toBe("daily_token_limit");
  });
  it("denies a single request that exceeds the per-request token cap", () => {
    expect(evaluateHopeAiDailyQuota({ requestsUsed: 0, tokensUsed: 0, requestedInputTokens: 4_000, requestedOutputTokens: 100, limits, now }).reason)
      .toBe("request_token_limit");
  });
  it("rejects invalid or unsafe quota counters", () => {
    expect(() => evaluateHopeAiDailyQuota({ requestsUsed: -1, tokensUsed: 0, requestedInputTokens: 1, requestedOutputTokens: 1, limits, now })).toThrow(/safe integers/);
  });
});
