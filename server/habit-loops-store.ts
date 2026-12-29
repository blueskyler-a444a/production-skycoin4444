import { randomInt } from "node:crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "./db";
import { imageboardPosts, imageboardThreads, imageboards, users } from "../drizzle/schema";
import {
  charityBossContributions,
  charityBossGoals,
  charityDateRaffleEntries,
  charityWagerRounds,
  communityPerkWindows,
  dailyWheelInventory,
  dailyWheelSpins,
  globalActivityTicker,
  habitLoginStreaks,
  profileFrameBadges,
  streakChestClaims,
  streakFreezePurchases,
  tickerCongratulations,
  universalTips,
  weeklyLeaderboardAwards,
} from "../drizzle/schema-extended";
import { sanitizePublicTickerItems } from "@shared/public-ticker";
import {
  BOSS_FLASH_SALE_BPS,
  BOSS_FLASH_SALE_HOURS,
  BOSS_GOAL_TARGET_SKY444T,
  BOSS_PERK_XP_MULTIPLIER,
  DAILY_WHEEL_SLICES,
  HABIT_LOOPS_DISCLAIMER,
  LEADERBOARD_TABS,
  PROFILE_FRAME_BADGES,
  STREAK_CHESTS,
  STREAK_FREEZE_COST_SKY444T,
  bossCauseForWeek,
  chestCycle,
  daysBetweenUtc,
  leagueFromScore,
  pickWeightedSlice,
  previousUtcDay,
  sliceIndex,
  utcDayStamp,
  utcWeekEnd,
  utcWeekStamp,
  type LeaderboardTabId,
  type TickerKind,
} from "@shared/habit-loops";
import { creditSandboxAmount, debitSky444t, getUserSky444tBalance } from "./ecosystem-pillars-store";

type TickerRow = {
  id: number;
  sourceKey: string;
  kind: string;
  actorUserId: number | null;
  actorHandle: string;
  headline: string;
  amount: number;
  href: string | null;
  createdAt: Date;
};

type CongratsRow = { tickerId: number; fromUserId: number; tipId: number | null; createdAt: Date };
type SpinRow = { userId: number; utcDay: string; sliceId: string; prizeKind: string; prizeAmount: number; roll: number; createdAt: Date };
type InventoryRow = { userId: number; itemKind: string; quantity: number; couponBps: number; expiresAt: Date | null };
type StreakRow = { userId: number; currentStreak: number; bestStreak: number; lastLoginDay: string | null; freezeCount: number };
type ChestClaimRow = { userId: number; cycle: number; day: number; sky444t: number; xp: number; createdAt: Date };
type GoalRow = {
  id: number;
  weekStamp: string;
  causeId: string;
  causeLabel: string;
  targetSky444t: number;
  contributedSky444t: number;
  contributorCount: number;
  unlocked: boolean;
  unlockedAt: Date | null;
  adminNote: string | null;
};
type ContributionRow = { id: number; goalId: number; userId: number; amount: number; source: string; sourceRef: string | null; createdAt: Date };
type PerkRow = { perkId: string; weekStamp: string; startsAt: Date; endsAt: Date };
type BadgeRow = { userId: number; badgeId: string; weekStamp: string; awardedAt: Date };
type AwardRow = { weekStamp: string; tabId: string; userId: number; rank: number; score: number; leagueId: string };

const memory = {
  nextTickerId: 1,
  nextGoalId: 1,
  nextContributionId: 1,
  ticker: [] as TickerRow[],
  congrats: [] as CongratsRow[],
  spins: [] as SpinRow[],
  inventory: [] as InventoryRow[],
  streaks: new Map<number, StreakRow>(),
  chests: [] as ChestClaimRow[],
  goals: [] as GoalRow[],
  contributions: [] as ContributionRow[],
  perks: [] as PerkRow[],
  badges: [] as BadgeRow[],
  awards: [] as AwardRow[],
  handles: new Map<number, string>(),
};

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

export function resetHabitLoopsMemory() {
  memory.nextTickerId = 1;
  memory.nextGoalId = 1;
  memory.nextContributionId = 1;
  memory.ticker = [];
  memory.congrats = [];
  memory.spins = [];
  memory.inventory = [];
  memory.streaks = new Map();
  memory.chests = [];
  memory.goals = [];
  memory.contributions = [];
  memory.perks = [];
  memory.badges = [];
  memory.awards = [];
  memory.handles = new Map();
}

export function rememberHandle(userId: number, handle: string) {
  memory.handles.set(userId, handle);
}

async function actorHandle(userId: number | null | undefined) {
  if (!userId) return "community";
  if (memory.handles.has(userId)) return memory.handles.get(userId)!;
  const handle = await withDb(async (db) => {
    const [row] = await db.select({ username: users.username, name: users.name, displayName: users.displayName }).from(users).where(eq(users.id, userId)).limit(1);
    return row?.displayName || row?.username || row?.name || `user${userId}`;
  }, `user${userId}`);
  memory.handles.set(userId, handle);
  return handle;
}

async function bumpXp(userId: number, amount: number) {
  if (amount <= 0) return;
  await withDb(async (db) => {
    await db.update(users).set({ xp: sql`${users.xp} + ${amount}` }).where(eq(users.id, userId));
    return true;
  }, false);
}

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 3_600_000);
}

async function upsertInventory(userId: number, itemKind: string, quantityDelta: number, couponBps = 0, expiresAt: Date | null = null) {
  const existing = memory.inventory.find((row) => row.userId === userId && row.itemKind === itemKind);
  if (existing) {
    existing.quantity += quantityDelta;
    if (couponBps) existing.couponBps = Math.max(existing.couponBps, couponBps);
    if (expiresAt) existing.expiresAt = expiresAt;
  } else {
    memory.inventory.push({ userId, itemKind, quantity: Math.max(0, quantityDelta), couponBps, expiresAt });
  }
  await withDb(async (db) => {
    const [row] = await db.select().from(dailyWheelInventory).where(and(eq(dailyWheelInventory.userId, userId), eq(dailyWheelInventory.itemKind, itemKind))).limit(1);
    if (row) {
      await db.update(dailyWheelInventory).set({
        quantity: row.quantity + quantityDelta,
        couponBps: couponBps ? Math.max(row.couponBps, couponBps) : row.couponBps,
        expiresAt: expiresAt ?? row.expiresAt,
      }).where(eq(dailyWheelInventory.id, row.id));
    } else {
      await db.insert(dailyWheelInventory).values({
        userId,
        itemKind,
        quantity: Math.max(0, quantityDelta),
        couponBps,
        expiresAt,
      });
    }
    return true;
  }, false);
}

async function readInventory(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(dailyWheelInventory).where(eq(dailyWheelInventory.userId, userId));
  }, [] as InventoryRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.inventory.filter((row) => row.userId === userId);
  const now = Date.now();
  return rows.filter((row) => !row.expiresAt || row.expiresAt.getTime() > now);
}

export async function recordTickerHighlight(input: {
  sourceKey: string;
  kind: TickerKind;
  actorUserId?: number | null;
  headline: string;
  amount?: number;
  href?: string | null;
}) {
  const existingMemory = memory.ticker.find((row) => row.sourceKey === input.sourceKey);
  if (existingMemory) {
    existingMemory.headline = input.headline.slice(0, 240);
    existingMemory.href = input.href ?? existingMemory.href;
    await withDb(async (db) => {
      await db.update(globalActivityTicker).set({
        headline: existingMemory.headline,
        href: existingMemory.href,
      }).where(eq(globalActivityTicker.sourceKey, existingMemory.sourceKey));
      return true;
    }, false);
    return existingMemory;
  }
  const handle = await actorHandle(input.actorUserId);
  const row: TickerRow = {
    id: memory.nextTickerId++,
    sourceKey: input.sourceKey.slice(0, 80),
    kind: input.kind,
    actorUserId: input.actorUserId ?? null,
    actorHandle: handle,
    headline: input.headline.slice(0, 240),
    amount: input.amount ?? 0,
    href: input.href ?? null,
    createdAt: new Date(),
  };
  memory.ticker.unshift(row);
  const insertedId = await withDb(async (db) => {
    try {
      const result = await db.insert(globalActivityTicker).values({
        sourceKey: row.sourceKey,
        kind: row.kind,
        actorUserId: row.actorUserId,
        actorHandle: row.actorHandle,
        headline: row.headline,
        amount: row.amount,
        href: row.href,
      });
      return Number((result as { insertId?: number }).insertId ?? row.id);
    } catch {
      const [existing] = await db.select().from(globalActivityTicker).where(eq(globalActivityTicker.sourceKey, row.sourceKey)).limit(1);
      if (existing) {
        await db.update(globalActivityTicker).set({ headline: row.headline, href: row.href }).where(eq(globalActivityTicker.id, existing.id));
      }
      return existing?.id ?? row.id;
    }
  }, row.id);
  row.id = insertedId || row.id;
  return row;
}

async function refreshLiveHighlights() {
  await withDb(async (db) => {
    const tips = await db.select().from(universalTips).orderBy(desc(universalTips.createdAt)).limit(30);
    for (const tip of tips) {
      if (tip.amount >= 25) {
        await recordTickerHighlight({
          sourceKey: `tip:${tip.id}`,
          kind: "big-spoil",
          actorUserId: tip.senderId,
          headline: `${await actorHandle(tip.senderId)} spoiled ${tip.amount} SKY444T on ${tip.surface}`,
          amount: tip.amount,
          href: "/social",
        });
      }
    }
    const raffles = await db.select().from(charityDateRaffleEntries).orderBy(desc(charityDateRaffleEntries.createdAt)).limit(20);
    for (const entry of raffles) {
      if (entry.amount >= 500) {
        await recordTickerHighlight({
          sourceKey: `raffle:${entry.id}`,
          kind: "date-raffle",
          actorUserId: entry.userId,
          headline: `${await actorHandle(entry.userId)} entered a ${entry.amount} SKY444T Charity Date Raffle`,
          amount: entry.amount,
          href: "/dating",
        });
      }
    }
    const wagers = await db.select().from(charityWagerRounds).orderBy(desc(charityWagerRounds.createdAt)).limit(30);
    for (const round of wagers) {
      if (round.won && round.payout >= 40) {
        await recordTickerHighlight({
          sourceKey: `wager:${round.userId}:${round.nonce}:${round.createdAt.getTime()}`,
          kind: "big-win",
          actorUserId: round.userId,
          headline: `${await actorHandle(round.userId)} hit a ${round.payout} SKY444T charity wager win on ${round.game}`,
          amount: round.payout,
          href: "/gaming",
        });
      }
    }
    const boards = await db.select().from(imageboards);
    const boardById = new Map(boards.map((board) => [board.id, board]));
    const threads = await db.select().from(imageboardThreads).orderBy(desc(imageboardThreads.createdAt)).limit(12);
    for (const thread of threads) {
      const board = boardById.get(thread.boardId);
      const slug = board?.slug ?? "general";
      const [op] = thread.opPostId
        ? await db.select().from(imageboardPosts).where(eq(imageboardPosts.id, thread.opPostId)).limit(1)
        : [];
      await recordTickerHighlight({
        sourceKey: `board:${thread.id}`,
        kind: slug === "litty" ? "litty" : "board",
        actorUserId: op?.authorUserId ?? null,
        headline: `${board?.title || (slug === "litty" ? "Litty Lounge" : slug)} highlight: ${thread.subject}`.slice(0, 240),
        href: `/boards/${slug}/${thread.id}`,
      });
    }
    return true;
  }, false);

  const goal = await getBossGoal();
  if (goal.contributedSky444t > 0) {
    const pct = Math.min(100, Math.round((goal.contributedSky444t / goal.targetSky444t) * 100));
    await recordTickerHighlight({
      sourceKey: `boss:${goal.weekStamp}:${pct >= 100 ? "unlocked" : Math.floor(pct / 25) * 25}`,
      kind: pct >= 100 ? "boss-goal" : "charity-milestone",
      headline: pct >= 100
        ? `Weekly ${goal.causeLabel} boss goal unlocked: ${goal.contributedSky444t} / ${goal.targetSky444t} SKY444T`
        : `${goal.causeLabel} boss goal is ${pct}% complete · ${goal.contributorCount} contributors`,
      amount: goal.contributedSky444t,
      href: "/charity",
    });
  }
}

export async function getLiveTicker(limit = 16) {
  await refreshLiveHighlights();
  const dbRows = await withDb(async (db) => {
    return db.select().from(globalActivityTicker).orderBy(desc(globalActivityTicker.createdAt)).limit(Math.max(limit * 3, 24));
  }, [] as TickerRow[]);
  const items = sanitizePublicTickerItems(dbRows.length > 0 ? dbRows : memory.ticker, (item) => ({
    handle: item.actorHandle,
    text: item.headline,
    dedupe: item.sourceKey || `${item.actorHandle}|${item.headline}`,
  })).slice(0, limit);
  if (items.length === 0) {
    const warmup = await recordTickerHighlight({
      sourceKey: `warmup:${utcDayStamp()}`,
      kind: "charity-milestone",
      headline: "Live activity ticker is watching charity wagers, spoils, raffles, boards, and weekly boss goals.",
      href: "/leaderboards",
    });
    items.push(warmup);
  }
  return {
    items: items.map((item) => ({
      ...item,
      canCongratulate: Boolean(item.actorUserId),
    })),
    disclaimer: HABIT_LOOPS_DISCLAIMER,
    refreshedAt: new Date().toISOString(),
  };
}

export async function congratulateTickerItem(userId: number, tickerId: number) {
  const ticker = await withDb(async (db) => {
    const [row] = await db.select().from(globalActivityTicker).where(eq(globalActivityTicker.id, tickerId)).limit(1);
    return row ?? null;
  }, memory.ticker.find((row) => row.id === tickerId) ?? null);
  if (!ticker) return { success: false as const, message: "That highlight is no longer on the ticker." };
  const already = memory.congrats.find((row) => row.fromUserId === userId && row.tickerId === tickerId)
    || await withDb(async (db) => {
      const [row] = await db.select().from(tickerCongratulations).where(and(eq(tickerCongratulations.fromUserId, userId), eq(tickerCongratulations.tickerId, tickerId))).limit(1);
      return row ?? null;
    }, null);
  if (already) return { success: false as const, message: "You already congratulated this highlight.", already: true as const };
  if (!ticker.actorUserId) return { success: false as const, message: "This community highlight has no recipient to tip." };
  if (ticker.actorUserId === userId) return { success: false as const, message: "You cannot tip yourself from the ticker." };

  const tips = await import("./universal-tips-store");
  const tipped = await tips.sendUniversalTip({
    senderId: userId,
    recipientId: ticker.actorUserId,
    amount: 1,
    surface: "activity-ticker",
    targetId: String(tickerId),
    note: "Congratulate / Tip +1",
  });
  if (!tipped.success) return tipped;

  const congrats: CongratsRow = { tickerId, fromUserId: userId, tipId: tipped.tip.id, createdAt: new Date() };
  memory.congrats.push(congrats);
  await withDb(async (db) => {
    try {
      await db.insert(tickerCongratulations).values(congrats);
    } catch {
      // Unique constraint keeps congratulations idempotent.
    }
    return true;
  }, false);
  return {
    success: true as const,
    tip: tipped.tip,
    split: tipped.split,
    balance: tipped.balance,
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

async function applyWheelPrize(userId: number, slice: (typeof DAILY_WHEEL_SLICES)[number]) {
  if (slice.kind === "tokens") {
    const credited = await creditSandboxAmount(userId, slice.amount, "dailyCharityWheel", slice.id);
    if (!credited.success) return credited;
    return { success: true as const, balance: credited.balance };
  }
  if (slice.kind === "xp") {
    const multiplier = await getXpMultiplier();
    await bumpXp(userId, slice.amount * multiplier);
    return { success: true as const, xp: slice.amount * multiplier };
  }
  if (slice.kind === "coupon") {
    await upsertInventory(userId, "shop-coupon", 1, slice.amount * 100, hoursFromNow(72));
    return { success: true as const };
  }
  if (slice.kind === "raffle") {
    await upsertInventory(userId, "raffle-entry", 1, 0, hoursFromNow(168));
    return { success: true as const };
  }
  await upsertInventory(userId, "impact-boost", 1, 0, hoursFromNow(24));
  return { success: true as const };
}

export async function getDailyWheelStatus(userId: number | null) {
  const today = utcDayStamp();
  const slices = DAILY_WHEEL_SLICES.map((slice, index) => ({ ...slice, index }));
  if (!userId) {
    return { signedIn: false as const, today, canSpin: false, lastSpin: null, slices, inventory: [], disclaimer: HABIT_LOOPS_DISCLAIMER };
  }
  const lastSpin = await withDb(async (db) => {
    const [row] = await db.select().from(dailyWheelSpins).where(and(eq(dailyWheelSpins.userId, userId), eq(dailyWheelSpins.utcDay, today))).limit(1);
    return row ?? null;
  }, memory.spins.find((row) => row.userId === userId && row.utcDay === today) ?? null);
  return {
    signedIn: true as const,
    today,
    canSpin: !lastSpin,
    lastSpin: lastSpin ? { ...lastSpin, sliceIndex: sliceIndex(lastSpin.sliceId) } : null,
    slices,
    inventory: await readInventory(userId),
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

export async function spinDailyWheel(userId: number) {
  const today = utcDayStamp();
  const existing = await withDb(async (db) => {
    const [row] = await db.select().from(dailyWheelSpins).where(and(eq(dailyWheelSpins.userId, userId), eq(dailyWheelSpins.utcDay, today))).limit(1);
    return row ?? null;
  }, memory.spins.find((row) => row.userId === userId && row.utcDay === today) ?? null);
  if (existing) {
    return {
      success: false as const,
      message: "The Daily Charity Wheel already paid today's free spin.",
      alreadySpun: true as const,
      sliceId: existing.sliceId,
      sliceIndex: sliceIndex(existing.sliceId),
    };
  }
  const roll = randomInt(0, 1_000_000);
  const slice = pickWeightedSlice(roll);
  const spin: SpinRow = {
    userId,
    utcDay: today,
    sliceId: slice.id,
    prizeKind: slice.kind,
    prizeAmount: slice.amount,
    roll,
    createdAt: new Date(),
  };
  const db = await getDb();
  if (db) {
    try {
      await db.insert(dailyWheelSpins).values(spin);
    } catch {
      return { success: false as const, message: "The Daily Charity Wheel already paid today's free spin.", alreadySpun: true as const };
    }
  }
  if (memory.spins.some((row) => row.userId === userId && row.utcDay === today)) {
    return { success: false as const, message: "The Daily Charity Wheel already paid today's free spin.", alreadySpun: true as const };
  }
  memory.spins.push(spin);
  const applied = await applyWheelPrize(userId, slice);
  if (!applied.success) return applied;
  await recordTickerHighlight({
    sourceKey: `wheel:${userId}:${today}`,
    kind: "charity-milestone",
    actorUserId: userId,
    headline: `${await actorHandle(userId)} spun the Daily Charity Wheel and won ${slice.label}`,
    amount: slice.kind === "tokens" ? slice.amount : 0,
    href: "/gaming",
  });
  return {
    success: true as const,
    slice,
    sliceIndex: sliceIndex(slice.id),
    roll,
    today,
    inventory: await readInventory(userId),
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

export async function peekLoginStreak(userId: number): Promise<StreakRow> {
  return loadStreak(userId);
}

async function loadStreak(userId: number): Promise<StreakRow> {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(habitLoginStreaks).where(eq(habitLoginStreaks.userId, userId)).limit(1);
    return row ?? null;
  }, null);
  if (dbRow) return dbRow;
  return memory.streaks.get(userId) ?? { userId, currentStreak: 0, bestStreak: 0, lastLoginDay: null, freezeCount: 0 };
}

async function saveStreak(row: StreakRow) {
  memory.streaks.set(row.userId, row);
  await withDb(async (db) => {
    const [existing] = await db.select().from(habitLoginStreaks).where(eq(habitLoginStreaks.userId, row.userId)).limit(1);
    if (existing) {
      await db.update(habitLoginStreaks).set({
        currentStreak: row.currentStreak,
        bestStreak: row.bestStreak,
        lastLoginDay: row.lastLoginDay,
        freezeCount: row.freezeCount,
      }).where(eq(habitLoginStreaks.userId, row.userId));
    } else {
      await db.insert(habitLoginStreaks).values(row);
    }
    return true;
  }, false);
}

export async function syncLoginStreak(userId: number, today = utcDayStamp()) {
  const row = await loadStreak(userId);
  if (row.lastLoginDay === today) {
    return { alreadyCounted: true as const, freezeUsed: false as const, streak: row };
  }
  let freezeUsed = false;
  if (!row.lastLoginDay) {
    row.currentStreak = 1;
  } else {
    const gap = daysBetweenUtc(row.lastLoginDay, today);
    if (gap === 1) {
      row.currentStreak += 1;
    } else if (gap === 2 && row.freezeCount > 0) {
      row.freezeCount -= 1;
      row.currentStreak += 1;
      freezeUsed = true;
    } else {
      row.currentStreak = 1;
    }
  }
  row.lastLoginDay = today;
  row.bestStreak = Math.max(row.bestStreak, row.currentStreak);
  await saveStreak(row);
  return { alreadyCounted: false as const, freezeUsed, streak: row };
}

export async function getStreakChests(userId: number | null) {
  if (!userId) {
    return {
      signedIn: false as const,
      streak: 0,
      freezeCount: 0,
      freezeCost: STREAK_FREEZE_COST_SKY444T,
      chests: STREAK_CHESTS.map((chest) => ({ ...chest, unlocked: false, claimed: false })),
      disclaimer: HABIT_LOOPS_DISCLAIMER,
    };
  }
  await syncLoginStreak(userId);
  const streak = await loadStreak(userId);
  const { cycle, day } = chestCycle(streak.currentStreak);
  const claims = await withDb(async (db) => {
    return db.select().from(streakChestClaims).where(and(eq(streakChestClaims.userId, userId), eq(streakChestClaims.cycle, cycle)));
  }, memory.chests.filter((row) => row.userId === userId && row.cycle === cycle));
  return {
    signedIn: true as const,
    streak: streak.currentStreak,
    bestStreak: streak.bestStreak,
    freezeCount: streak.freezeCount,
    freezeCost: STREAK_FREEZE_COST_SKY444T,
    cycle,
    currentDay: day,
    chests: STREAK_CHESTS.map((chest) => ({
      ...chest,
      unlocked: day >= chest.day,
      claimed: claims.some((claim) => claim.day === chest.day),
    })),
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

export async function claimStreakChest(userId: number, day: number) {
  const chest = STREAK_CHESTS.find((item) => item.day === day);
  if (!chest) return { success: false as const, message: "Unknown streak chest." };
  await syncLoginStreak(userId);
  const streak = await loadStreak(userId);
  const progress = chestCycle(streak.currentStreak);
  if (progress.day < chest.day) return { success: false as const, message: `Reach day ${chest.day} of the login streak to open this chest.` };
  const already = memory.chests.find((row) => row.userId === userId && row.cycle === progress.cycle && row.day === day)
    || await withDb(async (db) => {
      const [row] = await db.select().from(streakChestClaims).where(and(
        eq(streakChestClaims.userId, userId),
        eq(streakChestClaims.cycle, progress.cycle),
        eq(streakChestClaims.day, day),
      )).limit(1);
      return row ?? null;
    }, null);
  if (already) return { success: false as const, message: "This streak chest is already claimed." };
  if (chest.sky444t > 0) {
    const credited = await creditSandboxAmount(userId, chest.sky444t, "streakChest", `day-${day}`);
    if (!credited.success) return credited;
  }
  if (chest.xp > 0) await bumpXp(userId, chest.xp * await getXpMultiplier());
  if (chest.couponBps > 0) await upsertInventory(userId, "shop-coupon", 1, chest.couponBps, hoursFromNow(72));
  if (chest.raffleEntries > 0) await upsertInventory(userId, "raffle-entry", chest.raffleEntries, 0, hoursFromNow(168));
  if (chest.boostHours > 0) await upsertInventory(userId, "impact-boost", 1, 0, hoursFromNow(chest.boostHours));
  const claim: ChestClaimRow = { userId, cycle: progress.cycle, day, sky444t: chest.sky444t, xp: chest.xp, createdAt: new Date() };
  memory.chests.push(claim);
  await withDb(async (db) => {
    try {
      await db.insert(streakChestClaims).values(claim);
    } catch {
      // Unique claim protection.
    }
    return true;
  }, false);
  return { success: true as const, chest, balance: await getUserSky444tBalance(userId), disclaimer: HABIT_LOOPS_DISCLAIMER };
}

export async function buyStreakFreeze(userId: number) {
  const debit = await debitSky444t(userId, STREAK_FREEZE_COST_SKY444T, "streakFreeze", utcDayStamp());
  if (!debit.success) return debit;
  const streak = await loadStreak(userId);
  streak.freezeCount += 1;
  await saveStreak(streak);
  await withDb(async (db) => {
    await db.insert(streakFreezePurchases).values({ userId, costSky444t: STREAK_FREEZE_COST_SKY444T });
    return true;
  }, false);
  return {
    success: true as const,
    freezeCount: streak.freezeCount,
    cost: STREAK_FREEZE_COST_SKY444T,
    balance: debit.balance,
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

async function ensureBossGoal(weekStamp = utcWeekStamp()): Promise<GoalRow> {
  const existing = await withDb(async (db) => {
    const [row] = await db.select().from(charityBossGoals).where(eq(charityBossGoals.weekStamp, weekStamp)).limit(1);
    return row ?? null;
  }, memory.goals.find((row) => row.weekStamp === weekStamp) ?? null);
  if (existing) return existing;
  const cause = bossCauseForWeek(weekStamp);
  const created: GoalRow = {
    id: memory.nextGoalId++,
    weekStamp,
    causeId: cause.id,
    causeLabel: cause.label,
    targetSky444t: BOSS_GOAL_TARGET_SKY444T,
    contributedSky444t: 0,
    contributorCount: 0,
    unlocked: false,
    unlockedAt: null,
    adminNote: null,
  };
  memory.goals.push(created);
  const insertedId = await withDb(async (db) => {
    try {
      const result = await db.insert(charityBossGoals).values({
        weekStamp: created.weekStamp,
        causeId: created.causeId,
        causeLabel: created.causeLabel,
        targetSky444t: created.targetSky444t,
      });
      return Number((result as { insertId?: number }).insertId ?? created.id);
    } catch {
      const [row] = await db.select().from(charityBossGoals).where(eq(charityBossGoals.weekStamp, weekStamp)).limit(1);
      return row?.id ?? created.id;
    }
  }, created.id);
  created.id = insertedId || created.id;
  return created;
}

async function saveGoal(goal: GoalRow) {
  const idx = memory.goals.findIndex((row) => row.weekStamp === goal.weekStamp);
  if (idx >= 0) memory.goals[idx] = goal;
  else memory.goals.push(goal);
  await withDb(async (db) => {
    await db.update(charityBossGoals).set({
      causeId: goal.causeId,
      causeLabel: goal.causeLabel,
      targetSky444t: goal.targetSky444t,
      contributedSky444t: goal.contributedSky444t,
      contributorCount: goal.contributorCount,
      unlocked: goal.unlocked,
      unlockedAt: goal.unlockedAt,
      adminNote: goal.adminNote,
    }).where(eq(charityBossGoals.id, goal.id));
    return true;
  }, false);
}

async function unlockBossPerks(goal: GoalRow) {
  if (goal.unlocked) return;
  goal.unlocked = true;
  goal.unlockedAt = new Date();
  await saveGoal(goal);
  const weekEnd = utcWeekEnd(goal.weekStamp);
  const flashEnd = hoursFromNow(BOSS_FLASH_SALE_HOURS);
  const perks: PerkRow[] = [
    { perkId: "xp-2x", weekStamp: goal.weekStamp, startsAt: new Date(), endsAt: weekEnd },
    { perkId: "shop-flash-15", weekStamp: goal.weekStamp, startsAt: new Date(), endsAt: flashEnd },
  ];
  for (const perk of perks) {
    if (!memory.perks.some((row) => row.perkId === perk.perkId && row.weekStamp === perk.weekStamp)) memory.perks.push(perk);
    await withDb(async (db) => {
      try {
        await db.insert(communityPerkWindows).values(perk);
      } catch {
        // Unique perk window.
      }
      return true;
    }, false);
  }
  await recordTickerHighlight({
    sourceKey: `boss:${goal.weekStamp}:unlocked`,
    kind: "boss-goal",
    headline: `${goal.causeLabel} weekly boss goal reached. 2x XP and a 24h Super Shop 15% flash sale are live.`,
    amount: goal.contributedSky444t,
    href: "/charity",
  });
}

async function contributorCount(goalId: number) {
  const dbCount = await withDb(async (db) => {
    const rows = await db.select({ userId: charityBossContributions.userId }).from(charityBossContributions).where(eq(charityBossContributions.goalId, goalId));
    return new Set(rows.map((row) => row.userId)).size;
  }, Number.NaN);
  if (Number.isFinite(dbCount) && dbCount > 0) return dbCount;
  return new Set(memory.contributions.filter((row) => row.goalId === goalId).map((row) => row.userId)).size;
}

export async function getBossGoal() {
  const goal = await ensureBossGoal();
  const perks = await listActivePerks();
  const progress = Math.min(100, Math.round((goal.contributedSky444t / Math.max(1, goal.targetSky444t)) * 100));
  return {
    ...goal,
    progress,
    remaining: Math.max(0, goal.targetSky444t - goal.contributedSky444t),
    perks,
    xpMultiplier: perks.some((perk) => perk.perkId === "xp-2x") ? BOSS_PERK_XP_MULTIPLIER : 1,
    flashSaleBps: perks.some((perk) => perk.perkId === "shop-flash-15") ? BOSS_FLASH_SALE_BPS : 0,
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

export async function listActivePerks() {
  const now = new Date();
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(communityPerkWindows);
    return rows.filter((row) => row.endsAt.getTime() > now.getTime());
  }, [] as PerkRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.perks.filter((row) => row.endsAt.getTime() > now.getTime());
  return rows;
}

export async function getXpMultiplier() {
  const perks = await listActivePerks();
  return perks.some((perk) => perk.perkId === "xp-2x") ? BOSS_PERK_XP_MULTIPLIER : 1;
}

export async function getShopDiscountBps(userId?: number | null) {
  const perks = await listActivePerks();
  let bps = perks.some((perk) => perk.perkId === "shop-flash-15") ? BOSS_FLASH_SALE_BPS : 0;
  if (userId) {
    const inventory = await readInventory(userId);
    const coupon = inventory.find((row) => row.itemKind === "shop-coupon" && row.quantity > 0);
    if (coupon) bps = Math.max(bps, coupon.couponBps);
  }
  return bps;
}

export async function getCharityImpactMultiplier(userId: number) {
  const inventory = await readInventory(userId);
  return inventory.some((row) => row.itemKind === "impact-boost" && row.quantity > 0) ? 2 : 1;
}

export async function consumeRaffleEntry(userId: number) {
  const inventory = await readInventory(userId);
  const entry = inventory.find((row) => row.itemKind === "raffle-entry" && row.quantity > 0);
  if (!entry) return false;
  await upsertInventory(userId, "raffle-entry", -1);
  return true;
}

export async function recordBossContribution(input: {
  userId: number;
  amount: number;
  source: string;
  sourceRef?: string | null;
  debit?: boolean;
}) {
  if (!Number.isInteger(input.amount) || input.amount < 1) {
    return { success: false as const, message: "Contribution must be a positive whole SKY444T amount." };
  }
  const boosted = Math.round(input.amount * await getCharityImpactMultiplier(input.userId));
  if (input.debit) {
    const debit = await debitSky444t(input.userId, input.amount, "bossGoalContribution", input.source);
    if (!debit.success) return debit;
  }
  const goal = await ensureBossGoal();
  const sourceRef = (input.sourceRef ?? `${input.source}:${input.userId}:${Date.now()}`).slice(0, 80);
  const duplicate = memory.contributions.find((row) => row.source === input.source && row.sourceRef === sourceRef);
  if (duplicate) {
    return { success: true as const, duplicate: true as const, goal: await getBossGoal() };
  }
  const row: ContributionRow = {
    id: memory.nextContributionId++,
    goalId: goal.id,
    userId: input.userId,
    amount: boosted,
    source: input.source,
    sourceRef,
    createdAt: new Date(),
  };
  memory.contributions.push(row);
  await withDb(async (db) => {
    try {
      await db.insert(charityBossContributions).values({
        goalId: goal.id,
        userId: input.userId,
        amount: boosted,
        source: input.source,
        sourceRef,
      });
    } catch {
      return false;
    }
    return true;
  }, true);
  goal.contributedSky444t += boosted;
  goal.contributorCount = await contributorCount(goal.id);
  await saveGoal(goal);
  if (goal.contributedSky444t >= goal.targetSky444t) await unlockBossPerks(goal);
  try {
    const sprint82 = await import("./sprint82-store");
    await sprint82.noteSquadActivity(input.userId, "charity", sourceRef, boosted);
  } catch {
    // Squad turf tables may lag a migration.
  }
  return { success: true as const, amount: boosted, goal: await getBossGoal(), disclaimer: HABIT_LOOPS_DISCLAIMER };
}

export async function contributeToBossGoal(userId: number, amount: number) {
  return recordBossContribution({
    userId,
    amount,
    source: "direct",
    sourceRef: `direct:${userId}:${Date.now()}:${randomInt(1000, 9999)}`,
    debit: true,
  });
}

export async function adminSetBossGoal(input: {
  targetSky444t?: number;
  contributedSky444t?: number;
  causeId?: string;
  causeLabel?: string;
  unlocked?: boolean;
  adminNote?: string;
}) {
  const goal = await ensureBossGoal();
  if (typeof input.targetSky444t === "number") goal.targetSky444t = Math.max(1, Math.floor(input.targetSky444t));
  if (typeof input.contributedSky444t === "number") goal.contributedSky444t = Math.max(0, Math.floor(input.contributedSky444t));
  if (input.causeId) goal.causeId = input.causeId.slice(0, 32);
  if (input.causeLabel) goal.causeLabel = input.causeLabel.slice(0, 80);
  if (typeof input.adminNote === "string") goal.adminNote = input.adminNote.slice(0, 240);
  await saveGoal(goal);
  if (input.unlocked || goal.contributedSky444t >= goal.targetSky444t) await unlockBossPerks(goal);
  return getBossGoal();
}

async function loadUserCards(userIds: number[]) {
  const unique = [...new Set(userIds)];
  const cards = new Map<number, { id: number; displayName: string; username: string | null; avatar: string | null }>();
  await withDb(async (db) => {
    for (const id of unique) {
      const [row] = await db.select({
        id: users.id,
        displayName: users.displayName,
        username: users.username,
        name: users.name,
        avatar: users.avatar,
      }).from(users).where(eq(users.id, id)).limit(1);
      cards.set(id, {
        id,
        displayName: row?.displayName || row?.name || row?.username || `user${id}`,
        username: row?.username ?? null,
        avatar: row?.avatar ?? null,
      });
    }
    return true;
  }, false);
  for (const id of unique) {
    if (!cards.has(id)) {
      cards.set(id, { id, displayName: memory.handles.get(id) || `user${id}`, username: memory.handles.get(id) || null, avatar: null });
    }
  }
  return cards;
}

function weekStartDate(weekStamp: string) {
  return new Date(`${weekStamp}T00:00:00.000Z`);
}

async function scoresForTab(tab: LeaderboardTabId, weekStamp: string) {
  const start = weekStartDate(weekStamp);
  const scores = new Map<number, number>();
  const add = (userId: number, amount: number) => scores.set(userId, (scores.get(userId) ?? 0) + amount);

  if (tab === "donors") {
    const dbRows = await withDb(async (db) => {
      return db.select().from(charityBossContributions).where(gte(charityBossContributions.createdAt, start));
    }, [] as ContributionRow[]);
    const rows = dbRows.length > 0 ? dbRows : memory.contributions.filter((row) => row.createdAt >= start);
    for (const row of rows) add(row.userId, row.amount);
  }
  if (tab === "tippers") {
    const dbRows = await withDb(async (db) => {
      return db.select().from(universalTips).where(gte(universalTips.createdAt, start));
    }, [] as Array<{ senderId: number; amount: number }>);
    for (const row of dbRows) add(row.senderId, row.amount);
  }
  if (tab === "gamers") {
    const dbRows = await withDb(async (db) => {
      return db.select().from(charityWagerRounds).where(gte(charityWagerRounds.createdAt, start));
    }, [] as Array<{ userId: number; charityPoints: number; wager: number }>);
    for (const row of dbRows) add(row.userId, row.charityPoints || row.wager);
  }
  if (tab === "hosts") {
    const dbRows = await withDb(async (db) => {
      const threads = await db.select().from(imageboardThreads).where(gte(imageboardThreads.createdAt, start));
      const hosts: Array<{ authorUserId: number | null }> = [];
      for (const thread of threads) {
        if (!thread.opPostId) continue;
        const [op] = await db.select().from(imageboardPosts).where(eq(imageboardPosts.id, thread.opPostId)).limit(1);
        hosts.push({ authorUserId: op?.authorUserId ?? null });
      }
      return hosts;
    }, [] as Array<{ authorUserId: number | null }>);
    for (const row of dbRows) {
      if (row.authorUserId) add(row.authorUserId, 1);
    }
  }
  return [...scores.entries()]
    .map(([userId, score]) => ({ userId, score }))
    .sort((a, b) => b.score - a.score || a.userId - b.userId);
}

export async function awardProfileBadge(userId: number, badgeId: string, weekStamp = utcWeekStamp()) {
  await awardBadge(userId, badgeId, weekStamp);
}

async function awardBadge(userId: number, badgeId: string, weekStamp: string) {
  if (!memory.badges.some((row) => row.userId === userId && row.badgeId === badgeId && row.weekStamp === weekStamp)) {
    memory.badges.push({ userId, badgeId, weekStamp, awardedAt: new Date() });
  }
  await withDb(async (db) => {
    try {
      await db.insert(profileFrameBadges).values({ userId, badgeId, weekStamp });
    } catch {
      // Already awarded this week.
    }
    return true;
  }, false);
}

export async function getWeeklyLeaderboard(tab: LeaderboardTabId = "donors", weekStamp = utcWeekStamp()) {
  const ranked = await scoresForTab(tab, weekStamp);
  const cards = await loadUserCards(ranked.map((row) => row.userId));
  const entries = ranked.slice(0, 50).map((row, index) => {
    const league = leagueFromScore(row.score);
    return {
      rank: index + 1,
      userId: row.userId,
      score: row.score,
      leagueId: league.id,
      leagueLabel: league.label,
      user: cards.get(row.userId)!,
    };
  });
  for (const entry of entries) {
    memory.awards = memory.awards.filter((row) => !(row.weekStamp === weekStamp && row.tabId === tab && row.userId === entry.userId));
    memory.awards.push({ weekStamp, tabId: tab, userId: entry.userId, rank: entry.rank, score: entry.score, leagueId: entry.leagueId });
    await withDb(async (db) => {
      try {
        await db.insert(weeklyLeaderboardAwards).values({
          weekStamp,
          tabId: tab,
          userId: entry.userId,
          rank: entry.rank,
          score: entry.score,
          leagueId: entry.leagueId,
        });
      } catch {
        await db.update(weeklyLeaderboardAwards).set({
          rank: entry.rank,
          score: entry.score,
          leagueId: entry.leagueId,
        }).where(and(
          eq(weeklyLeaderboardAwards.weekStamp, weekStamp),
          eq(weeklyLeaderboardAwards.tabId, tab),
          eq(weeklyLeaderboardAwards.userId, entry.userId),
        ));
      }
      return true;
    }, false);
    if (entry.leagueId === "legend") await awardBadge(entry.userId, "legend", weekStamp);
    if (entry.leagueId === "diamond" || entry.leagueId === "legend") await awardBadge(entry.userId, "diamond", weekStamp);
    if (tab === "tippers" && entry.rank === 1) await awardBadge(entry.userId, "top-tipper", weekStamp);
    if (tab === "donors" && entry.rank === 1) await awardBadge(entry.userId, "charity-champion", weekStamp);
  }
  return {
    weekStamp,
    resetsAt: utcWeekEnd(weekStamp).toISOString(),
    tab,
    tabs: LEADERBOARD_TABS,
    entries,
    disclaimer: HABIT_LOOPS_DISCLAIMER,
  };
}

export async function getProfileFrameBadges(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(profileFrameBadges).where(eq(profileFrameBadges.userId, userId)).orderBy(desc(profileFrameBadges.awardedAt));
  }, [] as BadgeRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.badges.filter((row) => row.userId === userId);
  const latest = new Map<string, BadgeRow>();
  for (const row of rows) {
    if (!latest.has(row.badgeId)) latest.set(row.badgeId, row);
  }
  return PROFILE_FRAME_BADGES.map((badge) => ({
    ...badge,
    earned: latest.has(badge.id),
    weekStamp: latest.get(badge.id)?.weekStamp ?? null,
  }));
}

export async function getMyLeaderboardStanding(userId: number, tab: LeaderboardTabId = "donors") {
  const board = await getWeeklyLeaderboard(tab);
  const mine = board.entries.find((entry) => entry.userId === userId) ?? null;
  return { ...board, me: mine, badges: await getProfileFrameBadges(userId) };
}

export async function noteExternalCharity(userId: number, amount: number, source: string, sourceRef: string) {
  if (amount < 1) return;
  try {
    await recordBossContribution({ userId, amount, source, sourceRef, debit: false });
  } catch {
    // Habit-loop tables may lag a migration; original charity flow still succeeds.
  }
  try {
    const sprint82 = await import("./sprint82-store");
    const squadSource = source === "tip" ? "tip" : source === "wager" || source === "gaming" ? "game" : "charity";
    await sprint82.noteSquadActivity(userId, squadSource, sourceRef, amount);
    await sprint82.recordImpactReceipt({
      batchId: `ext:${source}:${sourceRef}`.slice(0, 48),
      categoryHint: source,
      source,
      amountSky444t: amount,
      impactPoints: amount,
    });
  } catch {
    // Sprint 82 squad and receipt tables may lag a migration.
  }
}

export { previousUtcDay, utcDayStamp, utcWeekStamp };
