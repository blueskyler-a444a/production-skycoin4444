import { describe, expect, it } from "vitest";
import {
  DAILY_WHEEL_SLICES,
  STREAK_CHESTS,
  STREAK_FREEZE_COST_SKY444T,
  chestCycle,
  leagueFromScore,
  pickWeightedSlice,
  utcWeekStamp,
} from "@shared/habit-loops";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import {
  adminSetBossGoal,
  buyStreakFreeze,
  claimStreakChest,
  contributeToBossGoal,
  getBossGoal,
  getLiveTicker,
  getStreakChests,
  getWeeklyLeaderboard,
  recordBossContribution,
  rememberHandle,
  spinDailyWheel,
  syncLoginStreak,
} from "./habit-loops-store";

const stamp = Date.now() % 100000;
const userA = 760000 + stamp;
const userB = 770000 + stamp;
const userC = 780000 + stamp;

async function seedUser(id: number) {
  rememberHandle(id, `habit${id}`);
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint76-${id}`, name: `sprint76-${id}`, username: `habit${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

function createAuthContext(id: number, role: "user" | "admin" = "user"): TrpcContext {
  return {
    user: {
      id,
      openId: `sprint76-${id}`,
      name: `sprint76-${id}`,
      role,
      email: null,
    } as TrpcContext["user"],
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 76 habit loops, boss goals, and weekly leaderboards", () => {
  it("defines the seven real wheel slices and escalating streak chests", () => {
    expect(DAILY_WHEEL_SLICES.map((slice) => slice.label)).toEqual([
      "+10 SKY444T",
      "+25 SKY444T",
      "+50 SKY444T",
      "+100 XP",
      "10% Super Shop Coupon",
      "Free Charity Date Raffle Entry",
      "2x Charity Impact Boost",
    ]);
    expect(STREAK_CHESTS).toHaveLength(7);
    expect(STREAK_CHESTS[6]?.sky444t).toBeGreaterThan(STREAK_CHESTS[0]?.sky444t ?? 0);
    expect(pickWeightedSlice(0).id).toBe("sky-10");
    expect(leagueFromScore(0).id).toBe("bronze");
    expect(leagueFromScore(1500).id).toBe("legend");
    expect(chestCycle(8)).toEqual({ cycle: 1, day: 1 });
    expect(utcWeekStamp(new Date("2026-12-23T12:00:00.000Z"))).toBe("2026-12-21");
  });

  it("pays one server-rolled daily wheel spin per UTC day", async () => {
    await seedUser(userA);
    await creditSandboxAmount(userA, 50, "sandboxStarterGrant", "sprint76-wheel");
    const first = await spinDailyWheel(userA);
    expect(first.success, "message" in first ? first.message : "").toBe(true);
    const second = await spinDailyWheel(userA);
    expect(second.success).toBe(false);
    if (!second.success) expect(second.message).toMatch(/already paid today's free spin/);
    const caller = appRouter.createCaller(createAuthContext(userA));
    const again = await caller.rewards.spinDailyWheel();
    expect(again.success).toBe(false);
  });

  it("sells a streak freeze and uses it to protect a missed day", async () => {
    await seedUser(userB);
    await creditSandboxAmount(userB, 80, "sandboxStarterGrant", "sprint76-freeze");
    const day1 = await syncLoginStreak(userB, "2026-12-20");
    expect(day1.streak.currentStreak).toBe(1);
    const bought = await buyStreakFreeze(userB);
    expect(bought.success, "message" in bought ? bought.message : "").toBe(true);
    if (bought.success) expect(bought.cost).toBe(STREAK_FREEZE_COST_SKY444T);
    const frozen = await syncLoginStreak(userB, "2026-12-22");
    expect(frozen.freezeUsed).toBe(true);
    expect(frozen.streak.currentStreak).toBe(2);
    expect(frozen.streak.freezeCount).toBe(0);
    const chests = await getStreakChests(userB);
    expect(chests.signedIn).toBe(true);
    const claimed = await claimStreakChest(userB, 1);
    expect(claimed.success, "message" in claimed ? claimed.message : "").toBe(true);
    const claimedAgain = await claimStreakChest(userB, 1);
    expect(claimedAgain.success).toBe(false);
  });

  it("progresses the weekly charity boss goal and unlocks global perks", async () => {
    await seedUser(userC);
    await creditSandboxAmount(userC, 200, "sandboxStarterGrant", "sprint76-boss");
    const before = await getBossGoal();
    const contributed = await contributeToBossGoal(userC, 25);
    expect(contributed.success, "message" in contributed ? contributed.message : "").toBe(true);
    const after = await getBossGoal();
    expect(after.contributedSky444t).toBeGreaterThanOrEqual(before.contributedSky444t + 25);
    expect(after.contributorCount).toBeGreaterThanOrEqual(1);
    const unlocked = await adminSetBossGoal({
      contributedSky444t: after.targetSky444t,
      unlocked: true,
      adminNote: "Sprint 76 test unlock",
    });
    expect(unlocked.unlocked).toBe(true);
    expect(unlocked.xpMultiplier).toBe(2);
    expect(unlocked.flashSaleBps).toBe(1500);
    const tracked = await recordBossContribution({
      userId: userC,
      amount: 10,
      source: "tip",
      sourceRef: `tip:sprint76:${stamp}`,
    });
    expect(tracked.success).toBe(true);
  });

  it("ranks weekly leaderboard tabs from stored scores and exposes live ticker items", async () => {
    await seedUser(userA);
    await seedUser(userC);
    await recordBossContribution({ userId: userA, amount: 40, source: "direct", sourceRef: `direct:rank:${stamp}:a` });
    await recordBossContribution({ userId: userC, amount: 90, source: "direct", sourceRef: `direct:rank:${stamp}:c` });
    const donors = await getWeeklyLeaderboard("donors");
    expect(donors.entries.length).toBeGreaterThan(0);
    expect(donors.entries[0]?.score).toBeGreaterThanOrEqual(donors.entries.at(-1)?.score ?? 0);
    const ticker = await getLiveTicker(12);
    expect(ticker.items.length).toBeGreaterThan(0);
    expect(ticker.items[0]?.headline.length).toBeGreaterThan(8);
    const caller = appRouter.createCaller(createAuthContext(userA, "admin"));
    const live = await caller.activity.getLiveTicker({ limit: 8 });
    expect(live.items.length).toBeGreaterThan(0);
    const board = await caller.leaderboards.weekly({ tab: "donors" });
    expect(board.tab).toBe("donors");
    const goal = await caller.charity.getBossGoal();
    expect(goal.targetSky444t).toBeGreaterThan(0);
  });
});
