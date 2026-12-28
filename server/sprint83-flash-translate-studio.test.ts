import { afterEach, describe, expect, it } from "vitest";
import {
  applyDiscountBps,
  formatCountdown,
  groupBuyQuote,
  groupBuyTierFor,
  remainingMs,
} from "@shared/sprint83-flash-drops";
import {
  hopeModeFallback,
  resolveHopeAssistantMode,
  splitHopeAiCharity,
} from "@shared/hope-ai-modes";
import {
  deterministicTranslateFallback,
  hashTranslationContent,
  normalizeTranslateLocale,
} from "@shared/sprint83-translation";
import { aggregateCreatorLedger, creatorLedgerCsv, tipGoalProgress } from "@shared/creator-studio";
import { generateHopeResponse, inferEmotionalState } from "./hope-ai-engine";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  checkoutFlashDrop,
  checkoutGroupBuy,
  getCreatorStudio,
  joinGroupBuy,
  listFlashDrops,
  listGroupBuys,
  recordHopeModeTurn,
  resetSprint83MemoryForTests,
  saveCreatorStudioSettings,
  seedCreatorLedgerForTests,
  translateTextCached,
} from "./sprint83-store";

const previousFlag = process.env.ENABLE_FINANCIAL_FEATURES;

afterEach(() => {
  process.env.ENABLE_FINANCIAL_FEATURES = previousFlag;
});

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint83-${id}`, name: `sprint83-${id}`, username: `sprint83-${id}` });
  } catch {
    // Unique id/openId collisions are fine on reruns.
  }
}

describe("Sprint 83 group-buy tier math and join idempotency", () => {
  it("unlocks 10/20/30 percent tiers and doubles charity at 10 buyers", () => {
    expect(groupBuyTierFor(1).discountBps).toBe(0);
    expect(groupBuyTierFor(3).discountBps).toBe(1000);
    expect(groupBuyTierFor(5).discountBps).toBe(2000);
    expect(groupBuyTierFor(10)).toMatchObject({ discountBps: 3000, charityMultiplier: 2 });
    expect(applyDiscountBps(100, 1000)).toBe(90);
    const quote = groupBuyQuote("SS-CHARITY-WATER", 10);
    expect(quote?.discountBps).toBe(3000);
    expect(quote?.charityMultiplier).toBe(2);
    expect(quote!.payableSky444t).toBeLessThan(quote!.listSky444t);
  });

  it("formats a live countdown and remaining window", () => {
    expect(formatCountdown(3661000)).toBe("01:01:01");
    expect(remainingMs(Date.now() + 5000)).toBeGreaterThan(0);
  });

  it("joins a group-buy once and treats a second join as idempotent", async () => {
    await resetSprint83MemoryForTests();
    await seedUser(83001);
    const listed = await listGroupBuys(83001);
    const group = listed.groups[listed.groups.length - 1];
    expect(group).toBeTruthy();
    const before = group.buyerCount;
    const first = await joinGroupBuy(83001, group.id);
    const mid = await listGroupBuys(83001);
    const second = await joinGroupBuy(83001, group.id);
    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    if (first.success) expect(first.alreadyJoined).toBe(false);
    if (second.success) expect(second.alreadyJoined).toBe(true);
    const after = await listGroupBuys(83001);
    const midCount = mid.groups.find((row) => row.id === group.id)?.buyerCount ?? 0;
    expect(midCount).toBe(before + 1);
    expect(after.groups.find((row) => row.id === group.id)?.buyerCount).toBe(midCount);
    expect(after.groups.find((row) => row.id === group.id)?.joined).toBe(true);
  });
});

describe("Sprint 83 HOPE AI mode routing, metering charity split, and fallbacks", () => {
  it("routes unknown modes back to companion and returns specialized fallbacks", () => {
    expect(resolveHopeAssistantMode("nope")).toBe("companion");
    expect(resolveHopeAssistantMode("dating-wingman")).toBe("dating-wingman");
    expect(hopeModeFallback("dating-wingman", "opener")).toMatch(/Wingman offline fallback/);
    expect(hopeModeFallback("sky-school-tutor", "pgp")).toMatch(/Tutor offline fallback/);
    expect(hopeModeFallback("shop-stylist", "gift")).toMatch(/Stylist offline fallback/);
    expect(hopeModeFallback("code-coach", "docker")).toMatch(/Code coach offline fallback/);
  });

  it("splits 10 percent of billed HOPE cost to charity", () => {
    const split = splitHopeAiCharity(1);
    expect(split.charityBps).toBe(1000);
    expect(split.charityUsd).toBeCloseTo(0.1);
    expect(split.platformUsd).toBeCloseTo(0.9);
  });

  it("uses specialized fallback copy when the LLM key is unset", async () => {
    const signals = { userId: "83002", messageText: "Give me a respectful opener" };
    const analysis = inferEmotionalState(signals);
    const response = await generateHopeResponse(signals, analysis, "playful", "dating-wingman");
    expect(response.message).toMatch(/Wingman offline fallback|opener|respectful/i);
    const recorded = await recordHopeModeTurn({
      userId: 83002,
      assistantMode: "dating-wingman",
      billedUsd: 0.02,
      fallback: true,
    });
    expect(recorded.mode).toBe("dating-wingman");
    expect(recorded.split.charityUsd).toBeCloseTo(0.002);
  });
});

describe("Sprint 83 translation caching and locale validation", () => {
  it("accepts the eight supported locales and rejects unknown ones", () => {
    expect(normalizeTranslateLocale("Spanish")).toBe("es");
    expect(normalizeTranslateLocale("ja")).toBe("ja");
    expect(normalizeTranslateLocale("ar")).toBe("ar");
    expect(normalizeTranslateLocale("xx")).toBeNull();
  });

  it("caches by content hash and target language with a deterministic fallback", async () => {
    await resetSprint83MemoryForTests();
    const first = await translateTextCached({ text: "Hello", targetLanguage: "es" });
    const second = await translateTextCached({ text: "Hello", targetLanguage: "es" });
    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    if (first.success && second.success) {
      expect(first.translated).toBe("hola");
      expect(second.fromCache).toBe(true);
      expect(first.contentHash).toBe(await hashTranslationContent("Hello"));
    }
    const bad = await translateTextCached({ text: "Hello", targetLanguage: "xx" });
    expect(bad.success).toBe(false);
    expect(deterministicTranslateFallback("Custom phrase", "fr")).toBe("[FR] Custom phrase");
  });
});

describe("Sprint 83 creator studio earnings aggregation", () => {
  it("aggregates tips, VIP, gifts, raffles, and bounties with CSV export", async () => {
    await resetSprint83MemoryForTests();
    await seedUser(83010);
    seedCreatorLedgerForTests(83010, [
      { id: "a", source: "universal-tips", amount: 85, charityAmount: 5, counterpartyId: 1, counterpartyName: "Ada", note: "tip", createdAt: "2026-12-23T00:00:00.000Z" },
      { id: "b", source: "vip-clubs", amount: 40, charityAmount: 5, counterpartyId: 2, counterpartyName: "Bea", note: "vip", createdAt: "2026-12-23T01:00:00.000Z" },
      { id: "c", source: "wishlist-gifts", amount: 25, charityAmount: 1, counterpartyId: 1, counterpartyName: "Ada", note: "Rose", createdAt: "2026-12-23T02:00:00.000Z" },
      { id: "d", source: "date-raffles", amount: 200, charityAmount: 250, counterpartyId: 3, counterpartyName: "Cy", note: "coffee", createdAt: "2026-12-23T03:00:00.000Z" },
      { id: "e", source: "bounties", amount: 10, charityAmount: 0, counterpartyId: null, counterpartyName: "Good Deed bounty", note: "cleanup", createdAt: "2026-12-23T04:00:00.000Z" },
    ]);
    const studio = await getCreatorStudio(83010);
    expect(studio.totals.totalEarned).toBeGreaterThanOrEqual(360);
    expect(studio.totals.charityRaised).toBeGreaterThanOrEqual(261);
    expect(studio.topSupporters[0]?.name).toBe("Cy");
    expect(studio.csv).toMatch(/createdAt,source,amountSky444t/);
    expect(tipGoalProgress(50, 100).pct).toBe(50);
    const aggregated = aggregateCreatorLedger(studio.ledger);
    expect(aggregated.totals["universal-tips"]).toBeGreaterThanOrEqual(85);
    await saveCreatorStudioSettings(83010, { tipGoalSky444t: 250, vipClubEnabled: true });
    const updated = await getCreatorStudio(83010);
    expect(updated.settings.tipGoalSky444t).toBe(250);
    expect(creatorLedgerCsv(studio.ledger)).toContain("date-raffles");
  });
});

describe("Sprint 83 flash drop checkout guardrails", () => {
  it("lists live flash drops with remaining stock", async () => {
    await resetSprint83MemoryForTests();
    const listed = await listFlashDrops();
    expect(listed.drops.length).toBeGreaterThan(0);
    expect(listed.drops[0]?.stockRemaining).toBeGreaterThan(0);
    expect(listed.disclaimer).toMatch(/\$0 Sepolia/);
  });

  it("fail-closes SKY444T flash checkout when financial features are off", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    await resetSprint83MemoryForTests();
    await seedUser(83020);
    const listed = await listFlashDrops();
    const result = await checkoutFlashDrop({ userId: 83020, dropId: listed.drops[0].id, paymentMethod: "sky444t" });
    expect(result.success).toBe(false);
  });

  it("records a sandbox flash-drop order when the financial sandbox is on", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    await resetSprint83MemoryForTests();
    await seedUser(83021);
    await creditSandboxAmount(83021, 500, "sandboxStarterGrant", "sprint83-flash");
    const listed = await listFlashDrops();
    const drop = listed.drops[0];
    const before = drop.stockRemaining;
    const result = await checkoutFlashDrop({ userId: 83021, dropId: drop.id, paymentMethod: "sky444t" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.remainingStock).toBe(before - 1);
  });

  it("checks out a group-buy at the current tier price", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    await resetSprint83MemoryForTests();
    await seedUser(83022);
    await creditSandboxAmount(83022, 500, "sandboxStarterGrant", "sprint83-group");
    const listed = await listGroupBuys(83022);
    const result = await checkoutGroupBuy(83022, listed.groups[0].id);
    expect(result.success).toBe(true);
  });
});
