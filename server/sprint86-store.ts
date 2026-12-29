import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  charityBossContributions,
  charityXpLedger,
  goodKarmaEvents,
  playerPresence,
  seasonTrophies,
  skySchoolLessonProgress,
  skySchoolLteProgress,
  streakVaultClaims,
  universalTips,
} from "../drizzle/schema-extended";
import {
  STREAK_FREEZE_COST_SKY444T,
  chestCycle,
  utcDayStamp,
} from "@shared/habit-loops";
import {
  RETURN_DIGEST_IDLE_MS,
  SEASON_TROPHIES,
  SEASON_TROPHY_TABS,
  SPRINT86_DISCLAIMER,
  STREAK_VAULT_DAYS,
  applyComebackMultiplier,
  comebackMultiplier,
  daysAwayFromLastLogin,
  trophyForTab,
  utcWeekEnd,
  utcWeekStamp,
  vaultDayForStreak,
  vaultRewardForDay,
  type SeasonTrophyTabId,
} from "@shared/sprint86";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";
import {
  buyStreakFreeze,
  getDailyWheelStatus,
  getWeeklyLeaderboard,
  peekLoginStreak,
  syncLoginStreak,
} from "./habit-loops-store";
import { unreadInboxCount } from "./private-inbox-store";
import { listFlashDrops } from "./sprint83-store";
import { getMySquad, getSquadLeaderboard } from "./sprint82-store";

type VaultClaimRow = {
  userId: number;
  utcDay: string;
  cycle: number;
  day: number;
  baseSky444t: number;
  baseCharityXp: number;
  multiplierBps: number;
  sky444t: number;
  charityXp: number;
  daysAway: number;
  freezeUsed: boolean;
  createdAt: Date;
};

type PresenceRow = {
  userId: number;
  lastSeenAt: Date;
  lastDigestAt: Date | null;
  vaultDay: string | null;
  vaultDaysAway: number;
  vaultMultiplierBps: number;
  vaultFreezeUsed: boolean;
};

type TrophyRow = {
  weekStamp: string;
  trophyId: string;
  tabId: string;
  userId: number;
  rank: number;
  score: number;
  awardedAt: Date;
};

type CharityXpRow = {
  userId: number;
  amount: number;
  source: string;
  sourceRef: string;
  createdAt: Date;
};

const memory = {
  claims: [] as VaultClaimRow[],
  presence: new Map<number, PresenceRow>(),
  trophies: [] as TrophyRow[],
  charityXp: [] as CharityXpRow[],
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

export function resetSprint86Memory() {
  memory.claims = [];
  memory.presence = new Map();
  memory.trophies = [];
  memory.charityXp = [];
  memory.handles = new Map();
}

export function rememberSprint86Handle(userId: number, handle: string) {
  memory.handles.set(userId, handle);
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

async function bumpXp(userId: number, amount: number) {
  if (amount <= 0) return;
  await withDb(async (db) => {
    await db.update(users).set({ xp: sql`${users.xp} + ${amount}` }).where(eq(users.id, userId));
    return true;
  }, false);
}

async function loadClaim(userId: number, utcDay: string) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(streakVaultClaims).where(and(
      eq(streakVaultClaims.userId, userId),
      eq(streakVaultClaims.utcDay, utcDay),
    )).limit(1);
    return row ?? null;
  }, null);
  if (dbRow) {
    return {
      userId: dbRow.userId,
      utcDay: dbRow.utcDay,
      cycle: dbRow.cycle,
      day: dbRow.day,
      baseSky444t: dbRow.baseSky444t,
      baseCharityXp: dbRow.baseCharityXp,
      multiplierBps: dbRow.multiplierBps,
      sky444t: dbRow.sky444t,
      charityXp: dbRow.charityXp,
      daysAway: dbRow.daysAway,
      freezeUsed: Boolean(dbRow.freezeUsed),
      createdAt: dbRow.createdAt,
    } satisfies VaultClaimRow;
  }
  return memory.claims.find((row) => row.userId === userId && row.utcDay === utcDay) ?? null;
}

async function charityXpTotal(userId: number) {
  const dbTotal = await withDb(async (db) => {
    const rows = await db.select({ amount: charityXpLedger.amount }).from(charityXpLedger).where(eq(charityXpLedger.userId, userId));
    return rows.reduce((sum, row) => sum + row.amount, 0);
  }, Number.NaN);
  if (Number.isFinite(dbTotal) && dbTotal > 0) return dbTotal;
  return memory.charityXp.filter((row) => row.userId === userId).reduce((sum, row) => sum + row.amount, 0);
}

async function recordCharityXp(userId: number, amount: number, source: string, sourceRef: string) {
  if (amount <= 0) return;
  if (memory.charityXp.some((row) => row.source === source && row.sourceRef === sourceRef)) return;
  memory.charityXp.push({ userId, amount, source, sourceRef, createdAt: new Date() });
  await withDb(async (db) => {
    try {
      await db.insert(charityXpLedger).values({ userId, amount, source, sourceRef });
    } catch {
      // Unique source protection.
    }
    return true;
  }, false);
}

function guestVaultPreview() {
  return {
    signedIn: false as const,
    today: utcDayStamp(),
    streak: 0,
    freezeCount: 0,
    freezeCost: STREAK_FREEZE_COST_SKY444T,
    currentDay: 1,
    cycle: 0,
    daysAway: 1,
    freezeUsed: false,
    comebackMultiplier: 1,
    claimedToday: false,
    shouldShowClaimModal: false,
    charityXp: 0,
    days: STREAK_VAULT_DAYS.map((row) => ({
      ...row,
      unlocked: false,
      claimed: false,
      previewSky444t: row.sky444t,
      previewCharityXp: row.charityXp,
    })),
    todayReward: { ...STREAK_VAULT_DAYS[0], previewSky444t: STREAK_VAULT_DAYS[0].sky444t, previewCharityXp: STREAK_VAULT_DAYS[0].charityXp },
    disclaimer: SPRINT86_DISCLAIMER,
    guestDemo: true as const,
  };
}

async function rememberComeback(userId: number, today: string, daysAway: number, multiplier: number, freezeUsed: boolean) {
  const current = await loadPresence(userId);
  await savePresence({
    ...current,
    vaultDay: today,
    vaultDaysAway: daysAway,
    vaultMultiplierBps: Math.round(multiplier * 100),
    vaultFreezeUsed: freezeUsed,
  });
}

export async function getStreakVault(userId: number | null) {
  if (!userId) return guestVaultPreview();
  const today = utcDayStamp();
  const before = await peekLoginStreak(userId);
  const pendingDaysAway = before.lastLoginDay && before.lastLoginDay !== today
    ? daysAwayFromLastLogin(before.lastLoginDay, today)
    : 1;
  const streakRow = await syncLoginStreak(userId);
  const streak = streakRow.streak.currentStreak;
  const { cycle, day } = chestCycle(Math.max(1, streak));
  const presence = await loadPresence(userId);
  const freezeUsed = streakRow.alreadyCounted
    ? (presence.vaultDay === today ? presence.vaultFreezeUsed : false)
    : streakRow.freezeUsed;
  const computedDaysAway = streakRow.alreadyCounted
    ? (presence.vaultDay === today ? presence.vaultDaysAway : 1)
    : pendingDaysAway;
  const multiplier = streakRow.alreadyCounted && presence.vaultDay === today
    ? presence.vaultMultiplierBps / 100
    : comebackMultiplier(computedDaysAway, freezeUsed);
  if (!streakRow.alreadyCounted) {
    await rememberComeback(userId, today, computedDaysAway, multiplier, freezeUsed);
  }
  const claim = await loadClaim(userId, today);
  const claims = await withDb(async (db) => {
    return db.select().from(streakVaultClaims).where(and(eq(streakVaultClaims.userId, userId), eq(streakVaultClaims.cycle, cycle)));
  }, memory.claims.filter((row) => row.userId === userId && row.cycle === cycle));
  const todayReward = vaultRewardForDay(day);
  return {
    signedIn: true as const,
    today,
    streak,
    bestStreak: streakRow.streak.bestStreak,
    freezeCount: streakRow.streak.freezeCount,
    freezeCost: STREAK_FREEZE_COST_SKY444T,
    currentDay: day,
    cycle,
    daysAway: computedDaysAway,
    freezeUsed,
    comebackMultiplier: multiplier,
    claimedToday: Boolean(claim),
    lastClaim: claim,
    shouldShowClaimModal: !claim,
    charityXp: await charityXpTotal(userId),
    days: STREAK_VAULT_DAYS.map((row) => ({
      ...row,
      unlocked: day >= row.day,
      claimed: claims.some((item) => item.day === row.day) || (row.day === day && Boolean(claim)),
      previewSky444t: applyComebackMultiplier(row.sky444t, row.day === day ? multiplier : 1),
      previewCharityXp: applyComebackMultiplier(row.charityXp, row.day === day ? multiplier : 1),
    })),
    todayReward: {
      ...todayReward,
      previewSky444t: applyComebackMultiplier(todayReward.sky444t, multiplier),
      previewCharityXp: applyComebackMultiplier(todayReward.charityXp, multiplier),
    },
    disclaimer: SPRINT86_DISCLAIMER,
    guestDemo: false as const,
  };
}

export async function claimStreakVault(userId: number) {
  const today = utcDayStamp();
  const existing = await loadClaim(userId, today);
  if (existing) {
    return { success: false as const, message: "Today's streak vault is already claimed.", alreadyClaimed: true as const, claim: existing };
  }
  const vault = await getStreakVault(userId);
  if (!vault.signedIn) return { success: false as const, message: "Sign in to claim the streak vault." };
  const reward = vault.todayReward;
  const sky444t = reward.previewSky444t;
  const charityXp = reward.previewCharityXp;
  if (sky444t > 0) {
    const credited = await creditSandboxAmount(userId, sky444t, "streakVault", `vault:${userId}:${today}`);
    if (!credited.success) return credited;
    try {
      const { awardEarnSource } = await import("./token-ledger");
      await awardEarnSource(userId, "dailyStreak", today);
    } catch {
      // Streak vault stays available if earn-source tables lag.
    }
  }
  if (charityXp > 0) {
    await bumpXp(userId, charityXp);
    await recordCharityXp(userId, charityXp, "streakVault", `vault:${userId}:${today}`);
  }
  const claim: VaultClaimRow = {
    userId,
    utcDay: today,
    cycle: vault.cycle,
    day: vault.currentDay,
    baseSky444t: reward.sky444t,
    baseCharityXp: reward.charityXp,
    multiplierBps: Math.round(vault.comebackMultiplier * 100),
    sky444t,
    charityXp,
    daysAway: vault.daysAway,
    freezeUsed: vault.freezeUsed,
    createdAt: new Date(),
  };
  memory.claims.push(claim);
  await withDb(async (db) => {
    try {
      await db.insert(streakVaultClaims).values(claim);
    } catch {
      // Unique daily claim protection.
    }
    return true;
  }, false);
  return {
    success: true as const,
    claim,
    reward,
    comebackMultiplier: vault.comebackMultiplier,
    balance: await getUserSky444tBalance(userId),
    charityXpTotal: await charityXpTotal(userId),
    disclaimer: SPRINT86_DISCLAIMER,
  };
}

export async function buyVaultStreakFreeze(userId: number) {
  return buyStreakFreeze(userId);
}

async function scoresForSeasonTab(tab: SeasonTrophyTabId, weekStamp: string) {
  const start = new Date(`${weekStamp}T00:00:00.000Z`);
  const scores = new Map<number, number>();
  const add = (userId: number, amount: number) => scores.set(userId, (scores.get(userId) ?? 0) + amount);

  if (tab === "tippers" || tab === "gamers") {
    const board = await getWeeklyLeaderboard(tab, weekStamp);
    for (const entry of board.entries) add(entry.userId, entry.score);
    return [...scores.entries()].map(([userId, score]) => ({ userId, score })).sort((a, b) => b.score - a.score || a.userId - b.userId);
  }

  if (tab === "learners") {
    const academy = await withDb(async (db) => {
      return db.select().from(skySchoolLessonProgress).where(gte(skySchoolLessonProgress.completedAt, start));
    }, [] as Array<{ userId: number }>);
    for (const row of academy) add(row.userId, 1);
    const lte = await withDb(async (db) => {
      return db.select().from(skySchoolLteProgress).where(gte(skySchoolLteProgress.updatedAt, start));
    }, [] as Array<{ userId: number; completed: boolean }>);
    for (const row of lte) {
      if (row.completed) add(row.userId, 1);
    }
  }

  if (tab === "heroes") {
    const donors = await withDb(async (db) => {
      return db.select().from(charityBossContributions).where(gte(charityBossContributions.createdAt, start));
    }, [] as Array<{ userId: number; amount: number }>);
    for (const row of donors) add(row.userId, row.amount);
    const karma = await withDb(async (db) => {
      return db.select().from(goodKarmaEvents).where(gte(goodKarmaEvents.createdAt, start));
    }, [] as Array<{ userId: number; karmaAwarded: number; sky444tAmount: number }>);
    for (const row of karma) add(row.userId, (row.sky444tAmount || 0) + (row.karmaAwarded || 0));
    const vaultXp = await withDb(async (db) => {
      return db.select().from(charityXpLedger).where(gte(charityXpLedger.createdAt, start));
    }, memory.charityXp.filter((row) => row.createdAt >= start));
    for (const row of vaultXp) add(row.userId, row.amount);
  }

  return [...scores.entries()]
    .map(([userId, score]) => ({ userId, score }))
    .sort((a, b) => b.score - a.score || a.userId - b.userId);
}

async function awardSeasonTrophy(row: TrophyRow) {
  if (!memory.trophies.some((item) => item.weekStamp === row.weekStamp && item.trophyId === row.trophyId && item.userId === row.userId)) {
    memory.trophies.push(row);
  }
  await withDb(async (db) => {
    try {
      await db.insert(seasonTrophies).values(row);
    } catch {
      await db.update(seasonTrophies).set({
        rank: row.rank,
        score: row.score,
        tabId: row.tabId,
      }).where(and(
        eq(seasonTrophies.weekStamp, row.weekStamp),
        eq(seasonTrophies.trophyId, row.trophyId),
        eq(seasonTrophies.userId, row.userId),
      ));
    }
    return true;
  }, false);
}

export async function getSeasonLeaderboard(tab: SeasonTrophyTabId = "tippers", weekStamp = utcWeekStamp()) {
  const ranked = await scoresForSeasonTab(tab, weekStamp);
  const cards = await loadUserCards(ranked.map((row) => row.userId));
  const trophy = trophyForTab(tab);
  const entries = ranked.slice(0, 50).map((row, index) => ({
    rank: index + 1,
    userId: row.userId,
    score: row.score,
    user: cards.get(row.userId)!,
    trophyId: index === 0 && row.score > 0 ? trophy.trophyId : null,
  }));
  const leader = entries[0];
  if (leader && leader.score > 0) {
    await awardSeasonTrophy({
      weekStamp,
      trophyId: trophy.trophyId,
      tabId: tab,
      userId: leader.userId,
      rank: 1,
      score: leader.score,
      awardedAt: new Date(),
    });
  }
  return {
    weekStamp,
    resetsAt: utcWeekEnd(weekStamp).toISOString(),
    tab,
    tabs: SEASON_TROPHY_TABS,
    trophies: SEASON_TROPHIES,
    entries,
    live: true as const,
    disclaimer: SPRINT86_DISCLAIMER,
  };
}

export async function getSeasonOverview(weekStamp = utcWeekStamp()) {
  const boards = await Promise.all(SEASON_TROPHY_TABS.map((tab) => getSeasonLeaderboard(tab.id, weekStamp)));
  return {
    weekStamp,
    resetsAt: utcWeekEnd(weekStamp).toISOString(),
    boards: boards.map((board) => ({
      tab: board.tab,
      label: trophyForTab(board.tab).label,
      leader: board.entries[0] ?? null,
      entries: board.entries.slice(0, 5),
    })),
    disclaimer: SPRINT86_DISCLAIMER,
  };
}

export async function getProfileTrophies(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(seasonTrophies).where(eq(seasonTrophies.userId, userId));
  }, [] as TrophyRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.trophies.filter((row) => row.userId === userId);
  const trophies = rows
    .slice()
    .sort((a, b) => b.weekStamp.localeCompare(a.weekStamp) || a.trophyId.localeCompare(b.trophyId))
    .map((row) => {
      const meta = SEASON_TROPHIES.find((item) => item.id === row.trophyId);
      return {
        ...row,
        label: meta?.label ?? row.trophyId,
        summary: meta?.summary ?? "Weekly season trophy.",
      };
    });
  return { userId, trophies, disclaimer: SPRINT86_DISCLAIMER };
}

async function loadPresence(userId: number): Promise<PresenceRow> {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(playerPresence).where(eq(playerPresence.userId, userId)).limit(1);
    return row ?? null;
  }, null);
  if (dbRow) {
    return {
      userId,
      lastSeenAt: dbRow.lastSeenAt,
      lastDigestAt: dbRow.lastDigestAt ?? null,
      vaultDay: dbRow.vaultDay ?? null,
      vaultDaysAway: dbRow.vaultDaysAway ?? 1,
      vaultMultiplierBps: dbRow.vaultMultiplierBps ?? 100,
      vaultFreezeUsed: Boolean(dbRow.vaultFreezeUsed),
    };
  }
  return memory.presence.get(userId) ?? {
    userId,
    lastSeenAt: new Date(0),
    lastDigestAt: null,
    vaultDay: null,
    vaultDaysAway: 1,
    vaultMultiplierBps: 100,
    vaultFreezeUsed: false,
  };
}

async function savePresence(row: PresenceRow) {
  memory.presence.set(row.userId, row);
  await withDb(async (db) => {
    const [existing] = await db.select().from(playerPresence).where(eq(playerPresence.userId, row.userId)).limit(1);
    if (existing) {
      await db.update(playerPresence).set({
        lastSeenAt: row.lastSeenAt,
        lastDigestAt: row.lastDigestAt,
        vaultDay: row.vaultDay,
        vaultDaysAway: row.vaultDaysAway,
        vaultMultiplierBps: row.vaultMultiplierBps,
        vaultFreezeUsed: row.vaultFreezeUsed,
      }).where(eq(playerPresence.userId, row.userId));
    } else {
      await db.insert(playerPresence).values(row);
    }
    return true;
  }, false);
}

export async function markPresence(userId: number) {
  const current = await loadPresence(userId);
  const next = { ...current, lastSeenAt: new Date() };
  await savePresence(next);
  return next;
}

export async function markDigestSeen(userId: number) {
  const current = await loadPresence(userId);
  const next = { ...current, lastDigestAt: new Date(), lastSeenAt: new Date() };
  await savePresence(next);
  return { success: true as const };
}

async function tipsSince(userId: number, since: Date) {
  const rows = await withDb(async (db) => {
    return db.select().from(universalTips).where(and(eq(universalTips.recipientId, userId), gte(universalTips.createdAt, since)));
  }, [] as Array<{ amount: number; senderId: number }>);
  return {
    count: rows.length,
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
  };
}

export async function getReturnDigest(userId: number | null) {
  const flash = await listFlashDrops();
  const liveDrops = flash.drops.filter((drop) => drop.live).slice(0, 4);
  const season = await getSeasonOverview();
  if (!userId) {
    return {
      signedIn: false as const,
      showDigest: true as const,
      guestDemo: true as const,
      headline: "While you were away",
      summary: "Guests can preview the daily loop. Sign in with PGP to claim vault credits, streaks, and season trophies.",
      tips: { count: 0, amount: 0 },
      streak: { current: 0, freezeCount: 0, vaultClaimed: false, comebackMultiplier: 1 },
      unreadDms: 0,
      flashDrops: liveDrops.map((drop) => ({ id: drop.id, title: drop.title, slug: drop.slug, href: "/shop" })),
      squad: { name: null as string | null, rank: null as number | null, score: 0 },
      wheel: { canSpin: false, guestPreview: true },
      season,
      disclaimer: SPRINT86_DISCLAIMER,
    };
  }

  const presence = await loadPresence(userId);
  const idleMs = Date.now() - presence.lastSeenAt.getTime();
  const firstVisit = presence.lastSeenAt.getTime() === 0;
  const showDigest = firstVisit || idleMs >= RETURN_DIGEST_IDLE_MS || !presence.lastDigestAt;
  const since = presence.lastDigestAt ?? presence.lastSeenAt;
  const vault = await getStreakVault(userId);
  const wheel = await getDailyWheelStatus(userId);
  const unread = await unreadInboxCount(userId);
  const mine = await getMySquad(userId);
  const squadBoard = await getSquadLeaderboard();
  const squadRank = mine.squad ? squadBoard.entries.find((entry) => entry.squadId === mine.squad?.id) : null;
  const tips = await tipsSince(userId, since.getTime() === 0 ? new Date(Date.now() - 86_400_000) : since);

  return {
    signedIn: true as const,
    showDigest,
    guestDemo: false as const,
    headline: "While you were away",
    summary: vault.signedIn && vault.comebackMultiplier > 1
      ? `Comeback multiplier ${vault.comebackMultiplier}x is ready on today's streak vault.`
      : "Catch up on tips, streaks, messages, drops, squad rank, and today's free wheel spin.",
    tips,
    streak: {
      current: vault.signedIn ? vault.streak : 0,
      freezeCount: vault.signedIn ? vault.freezeCount : 0,
      vaultClaimed: vault.signedIn ? vault.claimedToday : false,
      comebackMultiplier: vault.signedIn ? vault.comebackMultiplier : 1,
    },
    unreadDms: unread.count,
    flashDrops: liveDrops.map((drop) => ({ id: drop.id, title: drop.title, slug: drop.slug, href: "/shop" })),
    squad: {
      name: mine.squad?.name ?? null,
      rank: squadRank?.rank ?? null,
      score: squadRank?.score ?? 0,
    },
    wheel: { canSpin: Boolean(wheel.canSpin), guestPreview: false },
    season,
    lastSeenAt: presence.lastSeenAt.toISOString(),
    disclaimer: SPRINT86_DISCLAIMER,
  };
}

export { vaultDayForStreak };
