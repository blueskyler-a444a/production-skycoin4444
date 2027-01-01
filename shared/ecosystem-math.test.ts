import { describe, expect, it } from "vitest";
import { EXAMPLE_HUNDRED_DOLLAR_SALE, formatUsdFromCents, splitSaleCents } from "./commission";
import {
  billedCostUsd,
  estimateTokensFromText,
  groqProviderCostUsd,
  meterHopeAiTurn,
  microUsdToUsd,
  resolveTokenUsage,
  unitEconomicsFromEvents,
  usdToMicroUsd,
} from "./hope-ai-metering";
import { bytesToFloat, digestToRoll, fairMessage } from "./provably-fair";
import { buildPledgeSharePath, clampPledgeAmount, computeCharityPledgeImpact, parsePledgeSearch } from "./charity-pledge";
import { scoreSkySchoolQuiz } from "./school-quiz";
import { applyLedgerDelta, previewSwap, previewTipSplit, previewTransfer, stakingRewardForElapsed } from "./token-ledger-math";

describe("marketplace commission split", () => {
  it("splits 44/56 and always conserves the sale amount", () => {
    expect(EXAMPLE_HUNDRED_DOLLAR_SALE).toMatchObject({ saleCents: 10_000, adminCents: 4_400, supplierCents: 5_600 });
    for (const cents of [0, 1, 3, 99, 101, 12_345, 999_999]) {
      const split = splitSaleCents(cents);
      expect(split.adminCents + split.supplierCents).toBe(split.saleCents);
      expect(split.adminCents).toBeGreaterThanOrEqual(0);
    }
  });

  it("clamps negative and non-finite sales to zero", () => {
    expect(splitSaleCents(-500).saleCents).toBe(0);
    expect(splitSaleCents(Number.NaN).saleCents).toBe(0);
    expect(splitSaleCents(Number.POSITIVE_INFINITY).saleCents).toBe(0);
  });

  it("formats cents, including negatives and garbage input", () => {
    expect(formatUsdFromCents(12_345)).toBe("$123.45");
    expect(formatUsdFromCents(-250)).toBe("-$2.50");
    expect(formatUsdFromCents(Number.NaN)).toBe("$0.00");
  });
});

describe("HOPE AI metering", () => {
  it("prefers provider usage and falls back to text estimates", () => {
    expect(resolveTokenUsage({ promptText: "x".repeat(40), completionText: "y", providerUsage: { prompt_tokens: 7, completion_tokens: 3 } }))
      .toEqual({ inputTokens: 7, outputTokens: 3, source: "provider" });
    expect(resolveTokenUsage({ promptText: "x".repeat(40), completionText: "yyyy", providerUsage: null }))
      .toEqual({ inputTokens: 10, outputTokens: 1, source: "estimate" });
    expect(resolveTokenUsage({ promptText: "x", completionText: "y", providerUsage: { prompt_tokens: -1, completion_tokens: 3 } }).source)
      .toBe("estimate");
    expect(estimateTokensFromText("")).toBe(1);
  });

  it("prices, margins, and converts to micro-USD without losing the minimum charge", () => {
    const cost = groqProviderCostUsd({ inputTokens: 1_000_000, outputTokens: 1_000_000 });
    expect(cost).toBeCloseTo(0.13, 10);
    expect(billedCostUsd(cost)).toBeCloseTo(0.1625, 10);
    expect(usdToMicroUsd(0)).toBe(1);
    expect(microUsdToUsd(usdToMicroUsd(0.1625))).toBeCloseTo(0.1625, 6);
    expect(() => billedCostUsd(-1)).toThrow(/non-negative/);
    expect(() => billedCostUsd(1, 0.5)).toThrow(/at least 1/);
    expect(() => usdToMicroUsd(Number.NaN)).toThrow(/non-negative/);
    expect(() => usdToMicroUsd(-0.01)).toThrow(/non-negative/);
    expect(() => groqProviderCostUsd({ inputTokens: -1, outputTokens: 0 })).toThrow(/non-negative/);
  });

  it("meters a turn end to end and aggregates unit economics", () => {
    const turn = meterHopeAiTurn({ promptText: "hello", completionText: "world", providerUsage: { prompt_tokens: 100, completion_tokens: 50 } });
    expect(turn.usage.source).toBe("provider");
    expect(turn.billedMicroUsd).toBeGreaterThanOrEqual(1);
    expect(turn.billedUsd).toBeGreaterThan(turn.providerCostUsd);
    const totals = unitEconomicsFromEvents([
      { inputTokens: 100, outputTokens: 50, providerCostUsd: 0.01, billedMicroUsd: 12_500 },
      { inputTokens: 200, outputTokens: 25, providerCostUsd: 0.02, billedMicroUsd: 25_000 },
    ]);
    expect(totals).toMatchObject({ requestCount: 2, totalTokens: 375, billedMicroUsd: 37_500 });
    expect(totals.netMarginUsd).toBeCloseTo(0.0075, 10);
    expect(unitEconomicsFromEvents([]).requestCount).toBe(0);
  });
});

describe("provably fair guest games", () => {
  const digest = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("derives deterministic rolls and floats in range", () => {
    expect(fairMessage("client", 7, 2)).toBe("client:7:2");
    expect(digestToRoll(digest)).toBe(0x01234567);
    expect(digestToRoll(digest, 1)).toBe(0x89abcdef);
    const value = bytesToFloat(digest);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
    expect(bytesToFloat("ffffffff")).toBeLessThan(1);
    expect(bytesToFloat("00000000")).toBe(0);
  });

  it("rejects malformed digests and cursors instead of returning NaN", () => {
    expect(() => digestToRoll("")).toThrow(/hex/);
    expect(() => digestToRoll("zzzzzzzz")).toThrow(/hex/);
    expect(() => bytesToFloat("abc")).toThrow(/hex/);
    expect(() => digestToRoll(digest, -1)).toThrow(/cursor/);
    expect(() => digestToRoll(digest, 1.5)).toThrow(/cursor/);
  });
});

describe("charity pledge calculator", () => {
  it("clamps amounts and falls back to a known cause", () => {
    expect(clampPledgeAmount(0)).toBe(1);
    expect(clampPledgeAmount(999_999)).toBe(10_000);
    expect(clampPledgeAmount(Number.NaN)).toBe(25);
    const impact = computeCharityPledgeImpact(25, "not-a-cause");
    expect(impact.amountSky444t).toBe(25);
    expect(impact.disclaimer).toMatch(/not verified/i);
  });

  it("round-trips share paths through search parsing", () => {
    const impact = computeCharityPledgeImpact(40, undefined);
    const path = buildPledgeSharePath(40, impact.causeId);
    const parsed = parsePledgeSearch(path.split("?")[1] ?? "");
    expect(parsed.amountSky444t).toBe(40);
    expect(parsed.causeId).toBe(impact.causeId);
    expect(parsePledgeSearch("?amount=abc").amountSky444t).toBe(25);
  });
});

describe("Sky School quiz scoring", () => {
  it("scores, percentages, and the 70% pass bar", () => {
    expect(scoreSkySchoolQuiz([1, 2, 3], [1, 2, 3])).toEqual({ score: 3, percent: 100, passed: true });
    expect(scoreSkySchoolQuiz([1, 9], [1, 2])).toEqual({ score: 1, percent: 50, passed: false });
    expect(scoreSkySchoolQuiz([], [])).toEqual({ score: 0, percent: 0, passed: false });
    expect(scoreSkySchoolQuiz([1], [1, 2, 3]).percent).toBe(33);
  });
});

describe("token ledger math (testnet preview only)", () => {
  it("conserves tip splits and rejects invalid amounts", () => {
    for (const amount of [1, 3, 100, 10_001]) {
      const split = previewTipSplit(amount);
      expect(split.recipient + split.platform + split.charity).toBe(amount);
    }
    expect(() => previewTipSplit(0)).toThrow(/positive whole/);
    expect(() => previewTipSplit(1.5)).toThrow(/positive whole/);
  });

  it("previews transfers, swaps, and staking without overdrawing", () => {
    expect(previewTransfer(100, 40)).toEqual({ senderAfter: 60, recipientCredit: 40 });
    expect(() => previewTransfer(10, 11)).toThrow(/Insufficient/);
    expect(applyLedgerDelta(5, -5)).toBe(0);
    expect(previewSwap(100, 1.5)).toEqual({ spent: 100, received: 150 });
    expect(() => previewSwap(1, 0.5)).toThrow(/less than 1/);
    expect(stakingRewardForElapsed(10_000, 1000, 365 * 24 * 60 * 60 * 1000)).toBe(1000);
    expect(stakingRewardForElapsed(10_000, 1000, 0)).toBe(0);
  });
});
