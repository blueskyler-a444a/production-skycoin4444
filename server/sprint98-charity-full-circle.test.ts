import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  IMPACT_DAILY_CAPS,
  IMPACT_GLOBAL_DAILY_CAP,
  applyDailyCap,
  applyGivingStreak,
  communityPotProgress,
  creditImpactPoints,
  unlockedGoalTiers,
} from "@shared/charity-full-circle";
import {
  charityCompanyReceipts,
  charityMatchHour,
  charityMonthVotes,
  charityQuestProgress,
  charityRaidMembers,
  impactPointLedger,
  impactProfiles,
} from "../drizzle/schema-extended";
import { getDb } from "./db";
import {
  earnImpactPoints,
  getCommunityMeter,
  getImpactProfile,
  resetCharityFullCircleMemory,
  setMatchHour,
  spinCharityWheel,
  useStreakFreeze,
} from "./charity-full-circle-store";

async function clearCharityFullCircleDb() {
  const db = await getDb();
  if (!db) return;
  await db.delete(impactPointLedger);
  await db.delete(impactProfiles);
  await db.delete(charityMatchHour);
  await db.delete(charityMonthVotes);
  await db.delete(charityQuestProgress);
  await db.delete(charityRaidMembers);
  await db.delete(charityCompanyReceipts);
}

beforeEach(async () => {
  resetCharityFullCircleMemory();
  await clearCharityFullCircleDb();
});

afterEach(async () => {
  resetCharityFullCircleMemory();
  await clearCharityFullCircleDb();
});

describe("Sprint 98 ledger math", () => {
  it("applies match hour and wheel multipliers before caps", () => {
    const credit = creditImpactPoints({
      source: "school-lesson",
      matchHour: true,
      wheelMultiplierBps: 20_000,
      sourceEarnedToday: 0,
      globalEarnedToday: 0,
    });
    expect(credit.requested).toBe(20);
    expect(credit.awarded).toBe(20);
    expect(credit.capped).toBe(false);
  });

  it("enforces per-source and global daily caps", () => {
    const sourceCap = applyDailyCap({
      requested: 10,
      sourceEarnedToday: IMPACT_DAILY_CAPS["game-win"] - 3,
      globalEarnedToday: 10,
      source: "game-win",
    });
    expect(sourceCap.awarded).toBe(3);
    expect(sourceCap.capped).toBe(true);

    const globalCap = applyDailyCap({
      requested: 8,
      sourceEarnedToday: 0,
      globalEarnedToday: IMPACT_GLOBAL_DAILY_CAP - 2,
      source: "shop-order",
    });
    expect(globalCap.awarded).toBe(2);
    expect(globalCap.capped).toBe(true);
  });
});

describe("Sprint 98 streak freeze", () => {
  it("continues a streak across one missed day when a freeze is ready", () => {
    const kept = applyGivingStreak({
      lastGiveDay: "2026-12-01",
      today: "2026-12-03",
      streak: 4,
      freezeAvailable: true,
    });
    expect(kept).toMatchObject({ streak: 5, freezeUsed: true, continued: true, broken: false });
  });

  it("breaks a streak when a day is missed without a freeze", () => {
    const broken = applyGivingStreak({
      lastGiveDay: "2026-12-01",
      today: "2026-12-03",
      streak: 4,
      freezeAvailable: false,
    });
    expect(broken).toMatchObject({ streak: 1, freezeUsed: false, broken: true });
  });

  it("lets a player confirm a freeze is ready", async () => {
    await earnImpactPoints({ userId: 9801, source: "good-deed", sourceRef: "deed-1" });
    const profile = await getImpactProfile(9801);
    expect(profile.streak).toBe(1);
    const freeze = await useStreakFreeze(9801);
    expect(freeze.success).toBe(false);
  });
});

describe("Sprint 98 goal unlocks", () => {
  it("unlocks meals, trees, and school supplies at published thresholds", () => {
    expect(unlockedGoalTiers(399).every((tier) => !tier.unlocked)).toBe(true);
    expect(unlockedGoalTiers(400).find((tier) => tier.id === "meals")?.unlocked).toBe(true);
    expect(unlockedGoalTiers(1200).find((tier) => tier.id === "trees")?.unlocked).toBe(true);
    expect(unlockedGoalTiers(2400).find((tier) => tier.id === "school-supplies")?.unlocked).toBe(true);
    expect(communityPotProgress(2400).percent).toBe(100);
    expect(communityPotProgress(2400).unlockedCount).toBe(3);
  });
});

describe("Sprint 98 store caps and wheel", () => {
  it("stops awarding game-win drips after the daily source cap", async () => {
    let awarded = 0;
    for (let i = 0; i < 12; i += 1) {
      const result = await earnImpactPoints({
        userId: 9802,
        source: "game-win",
        sourceRef: `game-win-${i}`,
        basePoints: 2,
      });
      awarded += result.awarded;
    }
    expect(awarded).toBe(IMPACT_DAILY_CAPS["game-win"]);
  });

  it("records a daily wheel multiplier without requiring a purchase", async () => {
    const first = await spinCharityWheel(9803, 7);
    expect(first.success).toBe(true);
    if (first.success) {
      expect(first.multiplierBps).toBeGreaterThanOrEqual(10_000);
    }
    const second = await spinCharityWheel(9803, 8);
    expect(second.success).toBe(false);
  });

  it("doubles impact while Match Hour is live", async () => {
    await setMatchHour(1, true, 30);
    const result = await earnImpactPoints({
      userId: 9804,
      source: "school-lesson",
      sourceRef: "lesson-match",
    });
    expect(result.awarded).toBe(10);
    const meter = await getCommunityMeter();
    expect(meter.matchHour.live).toBe(true);
    expect(meter.disclaimer).toMatch(/not tax-deductible/i);
    expect(meter.disclaimer).toMatch(/company/i);
  });
});
