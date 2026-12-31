import { describe, expect, it } from "vitest";
import {
  billedCostUsd,
  estimateTokensFromText,
  groqProviderCostUsd,
  meterHopeAiTurn,
  providerTokenCostUsd,
  microUsdToUsd,
  resolveTokenUsage,
  unitEconomicsFromEvents,
  usdToMicroUsd,
} from "./hope-ai-metering";

describe("HOPE AI metering invariants", () => {

  it("estimates zero tokens for empty text rather than charging a phantom token", () => {
    expect(estimateTokensFromText("")).toBe(0);
    expect(resolveTokenUsage({
      promptText: "",
      completionText: "",
      providerUsage: null,
    })).toEqual({ inputTokens: 0, outputTokens: 0, source: "estimate" });
  });

  it("uses valid provider token counts and floors fractional counts", () => {
    expect(resolveTokenUsage({
      promptText: "prompt",
      completionText: "answer",
      providerUsage: { prompt_tokens: 12.9, completion_tokens: 4.8 },
    })).toEqual({ inputTokens: 12, outputTokens: 4, source: "provider" });
  });

  it("falls back to estimates when provider counts are incomplete or invalid", () => {
    expect(resolveTokenUsage({
      promptText: "12345678",
      completionText: "abcd",
      providerUsage: { prompt_tokens: -1, completion_tokens: 4 },
    })).toEqual({ inputTokens: 2, outputTokens: 4, source: "mixed" });
    expect(resolveTokenUsage({
      promptText: "1234",
      completionText: "123456",
      providerUsage: { prompt_tokens: 4 },
    })).toEqual({ inputTokens: 4, outputTokens: 2, source: "mixed" });
  });


  it("calculates costs using explicit provider-specific token rates", () => {
    const pricing = { model: "example-model", inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.2 };
    expect(providerTokenCostUsd({ inputTokens: 1_000_000, outputTokens: 1_000_000 }, pricing)).toBeCloseTo(0.3);
    const result = meterHopeAiTurn({
      promptText: "prompt",
      completionText: "completion",
      providerUsage: { prompt_tokens: 1_000_000, completion_tokens: 1_000_000 },
      pricing,
    });
    expect(result.providerCostUsd).toBeCloseTo(0.3);
    expect(result.pricingModel).toBe("example-model");
    expect(result.pricingSnapshot).toEqual(pricing);
    expect(result.billedUsd).toBeCloseTo(0.375);
  });

  it("rejects missing models and invalid provider token rates", () => {
    const usage = { inputTokens: 10, outputTokens: 5 };
    expect(() => providerTokenCostUsd(usage, { model: "", inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.1 })).toThrow(/model is required/);
    expect(() => providerTokenCostUsd(usage, { model: "m", inputUsdPerMillion: -1, outputUsdPerMillion: 0.1 })).toThrow(/finite and non-negative/);
    expect(() => providerTokenCostUsd(usage, { model: "m", inputUsdPerMillion: 0.1, outputUsdPerMillion: Number.NaN })).toThrow(/finite and non-negative/);
  });


  it("uses valid provider counts independently when only one field is available", () => {
    expect(resolveTokenUsage({
      promptText: "1234567890",
      completionText: "123456",
      providerUsage: { prompt_tokens: 8 },
    })).toEqual({ inputTokens: 8, outputTokens: 2, source: "mixed" });
    expect(resolveTokenUsage({
      promptText: "12345678",
      completionText: "1234",
      providerUsage: { completion_tokens: 3 },
    })).toEqual({ inputTokens: 2, outputTokens: 3, source: "mixed" });
    expect(resolveTokenUsage({
      promptText: "",
      completionText: "",
      providerUsage: { prompt_tokens: 0, completion_tokens: 0 },
    })).toEqual({ inputTokens: 0, outputTokens: 0, source: "provider" });
  });

  it("rejects negative, fractional, or unsafe token counts in cost calculations", () => {
    expect(() => groqProviderCostUsd({ inputTokens: -1, outputTokens: 0 })).toThrow(/safe integer/);
    expect(() => groqProviderCostUsd({ inputTokens: 1.5, outputTokens: 0 })).toThrow(/safe integer/);
    expect(() => groqProviderCostUsd({ inputTokens: Number.MAX_SAFE_INTEGER + 1, outputTokens: 0 })).toThrow(/safe integer/);
  });

  it("rejects negative and non-finite USD amounts", () => {
    expect(() => usdToMicroUsd(-0.01)).toThrow(/finite and non-negative/);
    expect(() => usdToMicroUsd(Number.NaN)).toThrow(/finite and non-negative/);
    expect(() => usdToMicroUsd(Number.POSITIVE_INFINITY)).toThrow(/finite and non-negative/);
  });

  it("rounds USD upward into integer micro-USD without exceeding safe precision", () => {
    expect(usdToMicroUsd(0)).toBe(1);
    expect(usdToMicroUsd(0.0000011)).toBe(2);
    expect(microUsdToUsd(125000)).toBe(0.125);
    expect(() => usdToMicroUsd(Number.MAX_SAFE_INTEGER)).toThrow(/safe micro-USD precision/);
    expect(() => microUsdToUsd(-1)).toThrow(/safe integer/);
  });

  it("rejects invalid provider cost and margin multipliers", () => {
    expect(() => billedCostUsd(-0.1)).toThrow(/non-negative/);
    expect(() => billedCostUsd(0.1, 0.9)).toThrow(/at least 1/);
  });

  it("aggregates only validated event values", () => {
    const summary = unitEconomicsFromEvents([{
      inputTokens: 100,
      outputTokens: 50,
      providerCostUsd: 0.00001,
      billedMicroUsd: 13,
    }]);
    expect(summary.requestCount).toBe(1);
    expect(summary.totalTokens).toBe(150);
    expect(summary.billedMicroUsd).toBe(13);
    expect(() => unitEconomicsFromEvents([{
      inputTokens: -100,
      outputTokens: 50,
      providerCostUsd: 0.00001,
      billedMicroUsd: 13,
    }])).toThrow(/safe integer/);
    expect(() => unitEconomicsFromEvents([{
      inputTokens: 100,
      outputTokens: 50,
      providerCostUsd: Number.NaN,
      billedMicroUsd: 13,
    }])).toThrow(/Provider cost/);
  });


  it("rejects token, billing, and provider-cost aggregate overflow", () => {
    const max = Number.MAX_SAFE_INTEGER;
    expect(() => unitEconomicsFromEvents([
      { inputTokens: max, outputTokens: 0, providerCostUsd: 0, billedMicroUsd: 0 },
      { inputTokens: 1, outputTokens: 0, providerCostUsd: 0, billedMicroUsd: 0 },
    ])).toThrow(/Input token total exceeds safe integer precision/);

    expect(() => unitEconomicsFromEvents([
      { inputTokens: max, outputTokens: 1, providerCostUsd: 0, billedMicroUsd: 0 },
    ])).toThrow(/Total token count exceeds safe integer precision/);

    expect(() => unitEconomicsFromEvents([
      { inputTokens: 0, outputTokens: 0, providerCostUsd: 0, billedMicroUsd: max },
      { inputTokens: 0, outputTokens: 0, providerCostUsd: 0, billedMicroUsd: 1 },
    ])).toThrow(/Billed micro-USD total exceeds safe integer precision/);

    expect(() => unitEconomicsFromEvents([
      { inputTokens: 0, outputTokens: 0, providerCostUsd: Number.MAX_VALUE, billedMicroUsd: 1 },
      { inputTokens: 0, outputTokens: 0, providerCostUsd: Number.MAX_VALUE, billedMicroUsd: 1 },
    ])).toThrow(/Provider cost total exceeds finite numeric range/);
  });

  it("preserves the normal metering result for valid turns", () => {
    const result = meterHopeAiTurn({
      promptText: "Hello",
      completionText: "Hi there",
      providerUsage: { prompt_tokens: 10, completion_tokens: 5 },
    });
    expect(result.usage.source).toBe("provider");
    expect(result.usage.inputTokens).toBe(10);
    expect(result.usage.outputTokens).toBe(5);
    expect(result.billedMicroUsd).toBeGreaterThan(0);
  });
});
