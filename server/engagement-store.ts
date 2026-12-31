import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  engagementActivityEvents,
  engagementBadges,
  engagementProfiles,
  engagementQuestProgress,
} from "../drizzle/schema-extended";
import {
  DAILY_QUESTS,
  ENGAGEMENT_BADGES,
  ENGAGEMENT_XP,
  applyStreakMultiplier,
  daysBetweenUtc,
  isDailyQuestId,
  nextStreak,
  questMatchesAction,
  rankFromXp,
  streakMultiplier,
  utcDayStamp,
  type DailyQuestId,
  type EngagementAction,
  type EngagementBadgeId,
} from "@shared/engagement";
import { handleFromTickerMessage, sanitizePublicTickerItems } from "@shared/public-ticker";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { creditSandboxAmount, getTreasurySnapshot, getImpactSummary } from "./ecosystem-pillars-store";
import { learningActivityMessage } from "./learning-event-privacy";

type ProfileRow = {
  userId: number;
  xp: number;
  rankId: string;
  currentStreak: number;
  bestStreak: number;
  lastActiveDay: string | null;
  lastSigninDay: string | null;
  winStreak: number;
  bestWinStreak: number;
  charityContributed: number;
  quizStreak: number;
};

type QuestRow = {
  userId: number;
  questId: string;
  dayStamp: string;
  progress: number;
  completed: boolean;
  claimed: boolean;
};

type BadgeRow = { userId: number; badgeId: string; awardedAt: Date };
type ActivityRow = { userId: number | null; kind: string; message: string; xp: number; createdAt: Date };

const memory = {
  profiles: new Map<number, ProfileRow>(),
  quests: [] as QuestRow[],
  badges: [] as BadgeRow[],
  activity: [] as ActivityRow[],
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

function emptyProfile(userId: number): ProfileRow {
  return {
    userId,
    xp: 0,
    rankId: "initiate",
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDay: null,
    lastSigninDay: null,
    winStreak: 0,
    bestWinStreak: 0,
    charityContributed: 0,
    quizStreak: 0,
  };
}

async function loadProfile(userId: number): Promise<ProfileRow> {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(engagementProfiles).where(eq(engagementProfiles.userId, userId)).limit(1);
    if (!row) return null;
    return {
      userId: row.userId,
      xp: row.xp,
      rankId: row.rankId,
      currentStreak: row.currentStreak,
      bestStreak: row.bestStreak,
      lastActiveDay: row.lastActiveDay,
      lastSigninDay: row.lastSigninDay,
      winStreak: row.winStreak,
      bestWinStreak: row.bestWinStreak,
      charityContributed: row.charityContributed,
      quizStreak: row.quizStreak,
    } satisfies ProfileRow;
  }, null as ProfileRow | null);
  return dbRow ?? memory.profiles.get(userId) ?? emptyProfile(userId);
}

async function saveProfile(profile: ProfileRow) {
  memory.profiles.set(profile.userId, profile);
  await withDb(async (db) => {
    await db.insert(engagementProfiles).values(profile).onDuplicateKeyUpdate({
      set: {
        xp: profile.xp,
        rankId: profile.rankId,
        currentStreak: profile.currentStreak,
        bestStreak: profile.bestStreak,
        lastActiveDay: profile.lastActiveDay,
        lastSigninDay: profile.lastSigninDay,
        winStreak: profile.winStreak,
        bestWinStreak: profile.bestWinStreak,
        charityContributed: profile.charityContributed,
        quizStreak: profile.quizStreak,
      },
    });
    return true;
  }, false);
}

async function bumpUserXp(userId: number, amount: number) {
  if (amount <= 0) return;
  await withDb(async (db) => {
    await db.update(users).set({ xp: sql`${users.xp} + ${amount}` }).where(eq(users.id, userId));
    return true;
  }, false);
}

async function listBadges(userId: number): Promise<BadgeRow[]> {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(engagementBadges).where(eq(engagementBadges.userId, userId));
    return rows.map((row) => ({ userId: row.userId, badgeId: row.badgeId, awardedAt: row.awardedAt }));
  }, [] as BadgeRow[]);
  if (dbRows.length > 0) return dbRows;
  return memory.badges.filter((row) => row.userId === userId);
}

async function awardBadge(userId: number, badgeId: EngagementBadgeId) {
  const existing = (await listBadges(userId)).some((row) => row.badgeId === badgeId);
  if (existing) return false;
  const row = { userId, badgeId, awardedAt: new Date() };
  memory.badges.push(row);
  await withDb(async (db) => {
    await db.insert(engagementBadges).values(row).onDuplicateKeyUpdate({ set: { badgeId } });
    return true;
  }, false);
  return true;
}

async function listQuestRows(userId: number, dayStamp: string): Promise<QuestRow[]> {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(engagementQuestProgress)
      .where(eq(engagementQuestProgress.userId, userId));
    return rows
      .filter((row) => row.dayStamp === dayStamp)
      .map((row) => ({
        userId: row.userId,
        questId: row.questId,
        dayStamp: row.dayStamp,
        progress: row.progress,
        completed: row.completed,
        claimed: row.claimed,
      }));
  }, [] as QuestRow[]);
  if (dbRows.length > 0) return dbRows;
  return memory.quests.filter((row) => row.userId === userId && row.dayStamp === dayStamp);
}

async function saveQuest(row: QuestRow) {
  memory.quests = memory.quests.filter((item) => !(item.userId === row.userId && item.questId === row.questId && item.dayStamp === row.dayStamp));
  memory.quests.push(row);
  await withDb(async (db) => {
    await db.insert(engagementQuestProgress).values(row).onDuplicateKeyUpdate({
      set: { progress: row.progress, completed: row.completed, claimed: row.claimed },
    });
    return true;
  }, false);
}

async function pushActivity(event: ActivityRow) {
  memory.activity.push(event);
  if (memory.activity.length > 80) memory.activity = memory.activity.slice(-80);
  await withDb(async (db) => {
    await db.insert(engagementActivityEvents).values(event);
    return true;
  }, false);
}

function actionMessage(handle: string, action: EngagementAction, xp: number) {
  const labels: Record<EngagementAction, string> = {
    dailySignIn: "signed in and kept the streak flame lit",
    boardPost: "opened a lawful board thread",
    boardReply: "bumped a board thread with a reply",
    boardReact: "reacted on a board post",
    schoolLesson: "completed a Sky School lesson",
    schoolQuiz: "cleared a Sky School quiz checkpoint",
    charityWager: "played a sandbox Charity Wager",
    gamingPlay: "logged an arcade score",
    marketplaceShop: "checked out a Super Shop sandbox cart",
    languagePractice: "practiced in Language Exchange",
  };
  return learningActivityMessage(action, xp) ?? `${handle} ${labels[action]} · +${xp} XP`;
}

async function actorHandle(userId: number) {
  return withDb(async (db) => {
    const rows = await db.select({ username: users.username, name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
    const row = rows[0];
    return row?.username || row?.name || `player-${userId}`;
  }, `player-${userId}`);
}

async function maybeAwardBadges(profile: ProfileRow, action: EngagementAction) {
  const unlocked: EngagementBadgeId[] = [];
  const tryAward = async (id: EngagementBadgeId) => {
    if (await awardBadge(profile.userId, id)) unlocked.push(id);
  };
  if (profile.currentStreak >= 1) await tryAward("first-flame");
  if (profile.currentStreak >= 7) await tryAward("week-fire");
  if (rankFromXp(profile.xp).rank.id !== "initiate") await tryAward("cipher-rank");
  if (action === "boardPost" || action === "boardReply") await tryAward("board-voice");
  if (action === "schoolLesson" || action === "schoolQuiz") await tryAward("school-spark");
  if (action === "charityWager" || action === "gamingPlay") await tryAward("arcade-pulse");
  if (action === "marketplaceShop") await tryAward("shop-runner");
  if (action === "languagePractice") await tryAward("language-spark");
  return unlocked;
}

async function bumpQuests(userId: number, action: EngagementAction, dayStamp: string) {
  for (const quest of DAILY_QUESTS) {
    if (!questMatchesAction(quest.id, action)) continue;
    const existing = (await listQuestRows(userId, dayStamp)).find((row) => row.questId === quest.id);
    const progress = Math.min(quest.target, (existing?.progress ?? 0) + 1);
    await saveQuest({
      userId,
      questId: quest.id,
      dayStamp,
      progress,
      completed: progress >= quest.target,
      claimed: existing?.claimed ?? false,
    });
  }
}

export async function recordEngagement(userId: number | null | undefined, action: EngagementAction, extras?: { charityPoints?: number; won?: boolean; quizPassed?: boolean }) {
  if (!userId) return null;
  const today = utcDayStamp();
  const profile = await loadProfile(userId);
  let xpGain = ENGAGEMENT_XP[action];
  try {
    const habit = await import("./habit-loops-store");
    xpGain *= await habit.getXpMultiplier();
  } catch {
    // Weekly 2x XP perk stays inactive until habit-loop tables exist.
  }
  let streak = nextStreak(profile.currentStreak, profile.lastActiveDay, today);
  if (profile.lastActiveDay && profile.lastActiveDay !== today && daysBetweenUtc(profile.lastActiveDay, today) === 2) {
    try {
      const growth = await import("./growth-store");
      if (await growth.isProMember(userId)) streak = profile.currentStreak + 1;
    } catch {
      // Streak shield stays off if Pro membership cannot be loaded.
    }
  }
  profile.currentStreak = streak;
  profile.bestStreak = Math.max(profile.bestStreak, streak);
  profile.lastActiveDay = today;
  if (action === "dailySignIn") profile.lastSigninDay = today;
  profile.xp += xpGain;
  profile.rankId = rankFromXp(profile.xp).rank.id;
  if (typeof extras?.charityPoints === "number") {
    profile.charityContributed += Math.max(0, extras.charityPoints);
  }
  if (action === "charityWager") {
    if (extras?.won) {
      profile.winStreak += 1;
      profile.bestWinStreak = Math.max(profile.bestWinStreak, profile.winStreak);
    } else {
      profile.winStreak = 0;
    }
  }
  if (action === "schoolQuiz") {
    profile.quizStreak = extras?.quizPassed ? profile.quizStreak + 1 : 0;
  }
  await saveProfile(profile);
  await bumpUserXp(userId, xpGain);
  await bumpQuests(userId, action, today);
  const badges = await maybeAwardBadges(profile, action);
  await pushActivity({
    userId,
    kind: action,
    message: actionMessage(await actorHandle(userId), action, xpGain),
    xp: xpGain,
    createdAt: new Date(),
  });
  try {
    const starter = await import("./starter-quest-store");
    await starter.noteStarterEngagement(userId, action);
  } catch {
    // Starter quests stay optional if their tables are not migrated yet.
  }
  return {
    xpAwarded: xpGain,
    badges,
    profile: await getEngagementHud(userId),
  };
}

export async function heartbeatDailySignIn(userId: number) {
  const today = utcDayStamp();
  const profile = await loadProfile(userId);
  if (profile.lastSigninDay === today) {
    return { alreadyCounted: true as const, hud: await getEngagementHud(userId) };
  }
  try {
    const growth = await import("./growth-store");
    await growth.safeGrowthHook(() => growth.maybeStreakAtRisk(userId, profile.lastActiveDay, today));
  } catch {
    // Streak reminders stay best-effort.
  }
  const recorded = await recordEngagement(userId, "dailySignIn");
  try {
    const habit = await import("./habit-loops-store");
    await habit.syncLoginStreak(userId);
  } catch {
    // Login-streak chests stay independent if habit-loop tables are unavailable.
  }
  return { alreadyCounted: false as const, hud: recorded?.profile ?? await getEngagementHud(userId) };
}

export async function getDailyQuests(userId: number | null) {
  const today = utcDayStamp();
  const profile = userId ? await loadProfile(userId) : null;
  const rows = userId ? await listQuestRows(userId, today) : [];
  const multiplier = streakMultiplier(profile?.currentStreak ?? 1);
  return {
    dayStamp: today,
    multiplier,
    disclaimer: SKY444T_TOKEN.disclaimer,
    quests: DAILY_QUESTS.map((quest) => {
      const row = rows.find((item) => item.questId === quest.id);
      return {
        ...quest,
        progress: row?.progress ?? 0,
        completed: row?.completed ?? false,
        claimed: row?.claimed ?? false,
        reward: applyStreakMultiplier(quest.baseReward, profile?.currentStreak ?? 1),
      };
    }),
  };
}

export async function claimDailyQuest(userId: number, questId: string) {
  if (!isDailyQuestId(questId)) return { success: false as const, message: "Unknown daily quest." };
  const today = utcDayStamp();
  const quest = DAILY_QUESTS.find((item) => item.id === questId)!;
  const row = (await listQuestRows(userId, today)).find((item) => item.questId === questId);
  if (!row?.completed) return { success: false as const, message: "Finish the quest before claiming the sandbox faucet." };
  if (row.claimed) return { success: false as const, message: "This quest reward is already claimed today." };
  const profile = await loadProfile(userId);
  const amount = applyStreakMultiplier(quest.baseReward, profile.currentStreak);
  const credited = await creditSandboxAmount(userId, amount, "dailyQuestFaucet", `${questId}:${today}`);
  if (!credited.success) return credited;
  await saveQuest({ ...row, claimed: true });
  await pushActivity({
    userId,
    kind: "questClaim",
    message: `Daily quest ${quest.title} paid ${amount} SKY444T sandbox tokens`,
    xp: 0,
    createdAt: new Date(),
  });
  try {
    const growth = await import("./growth-store");
    await growth.safeGrowthHook(() => growth.maybeQualifyReferral(userId, "dailyQuest"));
  } catch {
    // Referral qualification stays best-effort.
  }
  return {
    success: true as const,
    amount,
    multiplier: streakMultiplier(profile.currentStreak),
    balance: credited.balance,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function migrateGuestArcadeProgress(userId: number, input: { streak: number; bestStreak: number; winStreak: number }) {
  const profile = await loadProfile(userId);
  profile.currentStreak = Math.max(profile.currentStreak, Math.max(0, Math.floor(input.streak)));
  profile.bestStreak = Math.max(profile.bestStreak, Math.max(0, Math.floor(input.bestStreak)), profile.currentStreak);
  profile.winStreak = Math.max(profile.winStreak, Math.max(0, Math.floor(input.winStreak)));
  profile.bestWinStreak = Math.max(profile.bestWinStreak, profile.winStreak);
  await saveProfile(profile);
  await awardBadge(userId, "arcade-pulse");
  if (profile.currentStreak >= 1) await awardBadge(userId, "first-flame");
  if (profile.currentStreak >= 7) await awardBadge(userId, "week-fire");
  return {
    streak: profile.currentStreak,
    bestStreak: profile.bestStreak,
    winStreak: profile.winStreak,
    creditedSky444t: 0,
  };
}

export async function getEngagementHud(userId: number | null) {
  const treasury = await getTreasurySnapshot(userId);
  const impact = await getImpactSummary();
  if (!userId) {
    return {
      signedIn: false as const,
      streak: 0,
      bestStreak: 0,
      xp: 0,
      rank: rankFromXp(0),
      multiplier: 1,
      winStreak: 0,
      quizStreak: 0,
      sky444tBalance: 0,
      charityImpactPoints: impact.totalPoints,
      badges: [] as Array<{ id: string; title: string; summary: string; earned: boolean }>,
      token: SKY444T_TOKEN,
    };
  }
  const profile = await loadProfile(userId);
  const badges = await listBadges(userId);
  return {
    signedIn: true as const,
    streak: profile.currentStreak,
    bestStreak: profile.bestStreak,
    xp: profile.xp,
    rank: rankFromXp(profile.xp),
    multiplier: streakMultiplier(profile.currentStreak || 1),
    winStreak: profile.winStreak,
    bestWinStreak: profile.bestWinStreak,
    quizStreak: profile.quizStreak,
    sky444tBalance: treasury.userBalance,
    charityImpactPoints: impact.totalPoints,
    charityContributed: profile.charityContributed,
    badges: ENGAGEMENT_BADGES.map((badge) => ({
      ...badge,
      earned: badges.some((row) => row.badgeId === badge.id),
    })),
    token: SKY444T_TOKEN,
  };
}

export async function listActivityTicker(limit = 12) {
  const impact = await getImpactSummary();
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(engagementActivityEvents).orderBy(desc(engagementActivityEvents.createdAt)).limit(Math.max(limit * 3, 24));
    return rows.map((row) => ({
      kind: row.kind,
      message: row.message,
      xp: row.xp,
      createdAt: row.createdAt,
    }));
  }, [] as Array<{ kind: string; message: string; xp: number; createdAt: Date }>);
  const events = dbRows.length > 0 ? dbRows : [...memory.activity].slice(-limit).reverse();
  const milestones = [
    { kind: "charity", message: `Community charity impact is ${impact.totalPoints} sandbox points`, xp: 0, createdAt: new Date() },
    { kind: "treasury", message: "SKY444T remains a $0-value Sepolia test token with a 1,000,000 treasury", xp: 0, createdAt: new Date() },
  ];
  return sanitizePublicTickerItems([...events, ...milestones], (item) => ({
    handle: handleFromTickerMessage(item.message),
    text: item.message,
    dedupe: `${item.kind}|${item.message}`,
  })).slice(0, limit + 2);
}

export async function getEngagementLeaderboard(kind: "xp" | "streak" | "charity" = "xp") {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(engagementProfiles).limit(200);
    return rows.map((row) => ({
      userId: row.userId,
      xp: row.xp,
      streak: row.bestStreak,
      charity: row.charityContributed,
      rankId: row.rankId,
    }));
  }, [] as Array<{ userId: number; xp: number; streak: number; charity: number; rankId: string }>);
  const source = dbRows.length > 0
    ? dbRows
    : [...memory.profiles.values()].map((row) => ({
      userId: row.userId,
      xp: row.xp,
      streak: row.bestStreak,
      charity: row.charityContributed,
      rankId: row.rankId,
    }));
  const sorted = [...source].sort((a, b) => {
    if (kind === "streak") return b.streak - a.streak;
    if (kind === "charity") return b.charity - a.charity;
    return b.xp - a.xp;
  }).slice(0, 20);
  return sorted.map((row, index) => ({
    rank: index + 1,
    displayName: `player-${row.userId}`,
    xp: row.xp,
    streak: row.streak,
    charity: row.charity,
    rankId: row.rankId,
    value: kind === "streak" ? row.streak : kind === "charity" ? row.charity : row.xp,
  }));
}

export async function safeRecordEngagement(userId: number | null | undefined, action: EngagementAction, extras?: { charityPoints?: number; won?: boolean; quizPassed?: boolean }) {
  try {
    return await recordEngagement(userId, action, extras);
  } catch {
    return null;
  }
}
