import { desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import {
  charityCompanyReceipts,
  charityMatchHour,
  charityMonthVotes,
  charityQuestProgress,
  charityRaidMembers,
  impactPointLedger,
  impactProfiles,
} from "../drizzle/schema-extended";
import { COMMUNITY_CAUSES, isCommunityCauseId } from "@shared/good-karma";
import {
  CHARITY_BADGES,
  CHARITY_FULL_CIRCLE_DISCLAIMER,
  CHARITY_WHEEL_SLICES,
  DAILY_GOOD_DEED_QUESTS,
  IMPACT_EARN_RATE_LIMIT_PER_MINUTE,
  STREAK_FREEZE_EARN_EVERY,
  WEEKLY_RAID_GOAL,
  applyGivingStreak,
  badgesForProgress,
  charityVoteHubHook,
  communityPotProgress,
  creditImpactPoints,
  gameWinDrip,
  impactLevelFor,
  isImpactPointSource,
  pickWheelSlice,
  shopImpactPoints,
  tallyCharityPicks,
  tipRoundUpImpact,
  utcDayStamp,
  utcMonthStamp,
  utcWeekStamp,
  type ImpactPointSource,
} from "@shared/charity-full-circle";

type LedgerRow = {
  userId: number;
  source: ImpactPointSource;
  sourceRef: string;
  basePoints: number;
  awardedPoints: number;
  matchHour: boolean;
  wheelMultiplierBps: number;
  utcDay: string;
  utcMonth: string;
  createdAt: Date;
};

type ProfileRow = {
  userId: number;
  lifetimePoints: number;
  monthPoints: number;
  utcMonth: string;
  streak: number;
  lastGiveDay: string | null;
  freezeAvailable: boolean;
  freezeUsedWeek: string | null;
  wheelDay: string | null;
  wheelMultiplierBps: number;
  handle: string | null;
  teamId: string | null;
};

type VoteRow = { userId: number; utcMonth: string; causeId: string };
type QuestRow = { userId: number; utcDay: string; questId: string };
type RaidRow = { weekStamp: string; teamId: string; userId: number; points: number };
type ReceiptRow = {
  id: number;
  title: string;
  destination: string;
  amountNote: string;
  photoUrl: string;
  notes: string | null;
  enteredBy: number;
  createdAt: Date;
};

const memory = {
  ledger: [] as LedgerRow[],
  profiles: new Map<number, ProfileRow>(),
  votes: [] as VoteRow[],
  quests: [] as QuestRow[],
  raids: [] as RaidRow[],
  receipts: [] as ReceiptRow[],
  matchHour: { enabled: false, startedAt: null as Date | null, endsAt: null as Date | null, updatedBy: null as number | null },
  rate: new Map<string, number[]>(),
  nextReceiptId: 1,
  potCelebratedMonth: new Map<string, number>(),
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

export function resetCharityFullCircleMemory() {
  memory.ledger = [];
  memory.profiles = new Map();
  memory.votes = [];
  memory.quests = [];
  memory.raids = [];
  memory.receipts = [];
  memory.matchHour = { enabled: false, startedAt: null, endsAt: null, updatedBy: null };
  memory.rate = new Map();
  memory.nextReceiptId = 1;
  memory.potCelebratedMonth = new Map();
}

function emptyProfile(userId: number, month = utcMonthStamp()): ProfileRow {
  return {
    userId,
    lifetimePoints: 0,
    monthPoints: 0,
    utcMonth: month,
    streak: 0,
    lastGiveDay: null,
    freezeAvailable: false,
    freezeUsedWeek: null,
    wheelDay: null,
    wheelMultiplierBps: 10_000,
    handle: null,
    teamId: null,
  };
}

async function loadProfile(userId: number): Promise<ProfileRow> {
  const month = utcMonthStamp();
  const cached = memory.profiles.get(userId);
  if (cached) {
    if (cached.utcMonth !== month) {
      cached.utcMonth = month;
      cached.monthPoints = 0;
    }
    return cached;
  }
  const fromDb = await withDb(async (db) => {
    const [row] = await db.select().from(impactProfiles).where(eq(impactProfiles.userId, userId)).limit(1);
    return row ?? null;
  }, null);
  const profile = fromDb
    ? {
        userId,
        lifetimePoints: fromDb.lifetimePoints,
        monthPoints: fromDb.utcMonth === month ? fromDb.monthPoints : 0,
        utcMonth: month,
        streak: fromDb.streak,
        lastGiveDay: fromDb.lastGiveDay,
        freezeAvailable: fromDb.freezeAvailable,
        freezeUsedWeek: fromDb.freezeUsedWeek,
        wheelDay: fromDb.wheelDay,
        wheelMultiplierBps: fromDb.wheelMultiplierBps,
        handle: fromDb.handle,
        teamId: fromDb.teamId,
      }
    : emptyProfile(userId, month);
  memory.profiles.set(userId, profile);
  return profile;
}

async function saveProfile(profile: ProfileRow) {
  memory.profiles.set(profile.userId, profile);
  await withDb(async (db) => {
    await db.insert(impactProfiles).values({
      userId: profile.userId,
      lifetimePoints: profile.lifetimePoints,
      monthPoints: profile.monthPoints,
      utcMonth: profile.utcMonth,
      streak: profile.streak,
      lastGiveDay: profile.lastGiveDay,
      freezeAvailable: profile.freezeAvailable,
      freezeUsedWeek: profile.freezeUsedWeek,
      wheelDay: profile.wheelDay,
      wheelMultiplierBps: profile.wheelMultiplierBps,
      handle: profile.handle,
      teamId: profile.teamId,
    }).onDuplicateKeyUpdate({
      set: {
        lifetimePoints: profile.lifetimePoints,
        monthPoints: profile.monthPoints,
        utcMonth: profile.utcMonth,
        streak: profile.streak,
        lastGiveDay: profile.lastGiveDay,
        freezeAvailable: profile.freezeAvailable,
        freezeUsedWeek: profile.freezeUsedWeek,
        wheelDay: profile.wheelDay,
        wheelMultiplierBps: profile.wheelMultiplierBps,
        handle: profile.handle,
        teamId: profile.teamId,
      },
    });
    return true;
  }, false);
}

function earnedToday(userId: number, day: string, source?: ImpactPointSource) {
  return memory.ledger
    .filter((row) => row.userId === userId && row.utcDay === day && (!source || row.source === source))
    .reduce((sum, row) => sum + row.awardedPoints, 0);
}

function potForMonth(month: string) {
  return memory.ledger.filter((row) => row.utcMonth === month).reduce((sum, row) => sum + row.awardedPoints, 0);
}

function rateLimited(userId: number) {
  const key = String(userId);
  const now = Date.now();
  const windowStart = now - 60_000;
  const hits = (memory.rate.get(key) ?? []).filter((stamp) => stamp >= windowStart);
  if (hits.length >= IMPACT_EARN_RATE_LIMIT_PER_MINUTE) {
    memory.rate.set(key, hits);
    return true;
  }
  hits.push(now);
  memory.rate.set(key, hits);
  return false;
}

export async function getMatchHourState(now = new Date()) {
  const dbState = await withDb(async (db) => {
    const [row] = await db.select().from(charityMatchHour).limit(1);
    return row ?? null;
  }, null);
  const state = dbState
    ? { enabled: dbState.enabled, startedAt: dbState.startedAt, endsAt: dbState.endsAt, updatedBy: dbState.updatedBy }
    : memory.matchHour;
  const live = Boolean(state.enabled && (!state.endsAt || state.endsAt.getTime() > now.getTime()));
  return { ...state, live, multiplierBps: live ? 20_000 : 10_000 };
}

export async function setMatchHour(adminId: number, enabled: boolean, durationMinutes = 60) {
  const now = new Date();
  memory.matchHour = {
    enabled,
    startedAt: enabled ? now : memory.matchHour.startedAt,
    endsAt: enabled ? new Date(now.getTime() + Math.max(5, durationMinutes) * 60_000) : now,
    updatedBy: adminId,
  };
  await withDb(async (db) => {
    const [existing] = await db.select().from(charityMatchHour).limit(1);
    if (existing) {
      await db.update(charityMatchHour).set({
        enabled,
        startedAt: memory.matchHour.startedAt,
        endsAt: memory.matchHour.endsAt,
        updatedBy: adminId,
      }).where(eq(charityMatchHour.id, existing.id));
    } else {
      await db.insert(charityMatchHour).values({
        enabled,
        startedAt: memory.matchHour.startedAt,
        endsAt: memory.matchHour.endsAt,
        updatedBy: adminId,
      });
    }
    return true;
  }, false);
  return getMatchHourState();
}

async function hydrateLedger() {
  if (memory.ledger.length > 0) return;
  const rows = await withDb(async (db) => db.select().from(impactPointLedger).orderBy(desc(impactPointLedger.createdAt)).limit(5000), []);
  memory.ledger = rows.map((row) => ({
    userId: row.userId,
    source: isImpactPointSource(row.source) ? row.source : "quest",
    sourceRef: row.sourceRef,
    basePoints: row.basePoints,
    awardedPoints: row.awardedPoints,
    matchHour: row.matchHour,
    wheelMultiplierBps: row.wheelMultiplierBps,
    utcDay: row.utcDay,
    utcMonth: row.utcMonth,
    createdAt: row.createdAt,
  }));
}

export async function earnImpactPoints(input: {
  userId: number;
  source: ImpactPointSource;
  sourceRef: string;
  basePoints?: number;
  handle?: string | null;
}) {
  if (!Number.isInteger(input.userId) || input.userId <= 0) {
    return { success: false as const, message: "Sign in to earn Impact Points.", awarded: 0 };
  }
  if (rateLimited(input.userId)) {
    return { success: false as const, message: "Impact earning is cooling down. Try again in a minute.", awarded: 0, rateLimited: true as const };
  }
  await hydrateLedger();
  const sourceRef = input.sourceRef.slice(0, 96);
  if (memory.ledger.some((row) => row.source === input.source && row.sourceRef === sourceRef)) {
    return { success: true as const, awarded: 0, duplicate: true as const, message: "This Impact Point event was already recorded." };
  }
  const day = utcDayStamp();
  const month = utcMonthStamp();
  const profile = await loadProfile(input.userId);
  if (input.handle) profile.handle = input.handle.slice(0, 64);
  const match = await getMatchHourState();
  const wheelBps = profile.wheelDay === day ? profile.wheelMultiplierBps : 10_000;
  const credit = creditImpactPoints({
    source: input.source,
    basePoints: input.basePoints,
    matchHour: match.live,
    wheelMultiplierBps: wheelBps,
    sourceEarnedToday: earnedToday(input.userId, day, input.source),
    globalEarnedToday: earnedToday(input.userId, day),
  });
  if (credit.awarded <= 0) {
    return {
      success: true as const,
      awarded: 0,
      capped: true as const,
      message: "Daily Impact Point cap reached for this action.",
      pot: communityPotProgress(potForMonth(month)),
    };
  }

  const week = utcWeekStamp();
  const freezeAvailable = profile.freezeAvailable && profile.freezeUsedWeek !== week;
  const streak = applyGivingStreak({
    lastGiveDay: profile.lastGiveDay,
    today: day,
    streak: profile.streak,
    freezeAvailable,
  });
  profile.streak = streak.streak;
  profile.lastGiveDay = day;
  if (streak.freezeUsed) {
    profile.freezeAvailable = false;
    profile.freezeUsedWeek = week;
  }
  profile.lifetimePoints += credit.awarded;
  profile.monthPoints += credit.awarded;
  profile.utcMonth = month;
  if (profile.streak > 0 && profile.streak % STREAK_FREEZE_EARN_EVERY === 0) {
    profile.freezeAvailable = true;
  }

  const row: LedgerRow = {
    userId: input.userId,
    source: input.source,
    sourceRef,
    basePoints: input.basePoints ?? credit.requested,
    awardedPoints: credit.awarded,
    matchHour: credit.matchHour,
    wheelMultiplierBps: credit.wheelMultiplierBps,
    utcDay: day,
    utcMonth: month,
    createdAt: new Date(),
  };
  memory.ledger.unshift(row);
  await saveProfile(profile);
  await withDb(async (db) => {
    await db.insert(impactPointLedger).values(row);
    return true;
  }, false);

  if (profile.teamId) {
    await addRaidPoints(input.userId, profile.teamId, credit.awarded);
  }

  const pot = communityPotProgress(potForMonth(month));
  const previousUnlocks = memory.potCelebratedMonth.get(month) ?? 0;
  const goalHit = pot.unlockedCount > previousUnlocks;
  if (goalHit) memory.potCelebratedMonth.set(month, pot.unlockedCount);

  return {
    success: true as const,
    awarded: credit.awarded,
    capped: credit.capped,
    matchHour: credit.matchHour,
    wheelMultiplierBps: credit.wheelMultiplierBps,
    streak: profile.streak,
    freezeUsed: streak.freezeUsed,
    freezeAvailable: profile.freezeAvailable,
    level: impactLevelFor(profile.lifetimePoints),
    pot,
    goalHit,
    disclaimer: CHARITY_FULL_CIRCLE_DISCLAIMER,
  };
}

export async function safeEarnImpact(input: {
  userId: number;
  source: ImpactPointSource;
  sourceRef: string;
  basePoints?: number;
  handle?: string | null;
}) {
  try {
    return await earnImpactPoints(input);
  } catch {
    return { success: false as const, message: "Impact Points could not be recorded.", awarded: 0 };
  }
}

async function addRaidPoints(userId: number, teamId: string, points: number) {
  const weekStamp = utcWeekStamp();
  const existing = memory.raids.find((row) => row.weekStamp === weekStamp && row.userId === userId);
  if (existing) existing.points += points;
  else memory.raids.push({ weekStamp, teamId, userId, points });
  await withDb(async (db) => {
    await db.insert(charityRaidMembers).values({
      weekStamp,
      teamId,
      userId,
      points,
    }).onDuplicateKeyUpdate({
      set: { points: (existing?.points ?? points), teamId },
    });
    return true;
  }, false);
}

export async function joinCharityRaid(userId: number, teamId: string) {
  const clean = teamId.trim().slice(0, 64) || `crew-${userId}`;
  const profile = await loadProfile(userId);
  profile.teamId = clean;
  await saveProfile(profile);
  const weekStamp = utcWeekStamp();
  if (!memory.raids.some((row) => row.weekStamp === weekStamp && row.userId === userId)) {
    memory.raids.push({ weekStamp, teamId: clean, userId, points: 0 });
  }
  return getRaidBoard();
}

export async function getRaidBoard() {
  const weekStamp = utcWeekStamp();
  const members = memory.raids.filter((row) => row.weekStamp === weekStamp);
  const teams = new Map<string, { teamId: string; points: number; members: number }>();
  for (const member of members) {
    const current = teams.get(member.teamId) ?? { teamId: member.teamId, points: 0, members: 0 };
    current.points += member.points;
    current.members += 1;
    teams.set(member.teamId, current);
  }
  const ranked = [...teams.values()].sort((a, b) => b.points - a.points || a.teamId.localeCompare(b.teamId));
  return {
    weekStamp,
    goal: WEEKLY_RAID_GOAL,
    teams: ranked.map((team, index) => ({
      rank: index + 1,
      ...team,
      progress: Math.min(100, Math.round((team.points / WEEKLY_RAID_GOAL) * 100)),
      unlocked: team.points >= WEEKLY_RAID_GOAL,
    })),
  };
}

export async function spinCharityWheel(userId: number, roll = Date.now()) {
  const day = utcDayStamp();
  const profile = await loadProfile(userId);
  if (profile.wheelDay === day) {
    return { success: false as const, message: "Today's free Charity Wheel spin is already used.", alreadySpun: true as const, multiplierBps: profile.wheelMultiplierBps };
  }
  const picked = pickWheelSlice(roll);
  profile.wheelDay = day;
  profile.wheelMultiplierBps = picked.slice.multiplierBps;
  await saveProfile(profile);
  const earned = await earnImpactPoints({
    userId,
    source: "wheel",
    sourceRef: `wheel:${userId}:${day}`,
    basePoints: 2,
  });
  await completeQuest(userId, "spin-wheel");
  return {
    success: true as const,
    sliceIndex: picked.index,
    slice: picked.slice,
    slices: CHARITY_WHEEL_SLICES,
    multiplierBps: picked.slice.multiplierBps,
    earned,
    disclaimer: CHARITY_FULL_CIRCLE_DISCLAIMER,
  };
}

export async function completeQuest(userId: number, questId: string) {
  const quest = DAILY_GOOD_DEED_QUESTS.find((item) => item.id === questId);
  if (!quest) return { success: false as const, message: "Unknown Good Deed quest." };
  const day = utcDayStamp();
  if (memory.quests.some((row) => row.userId === userId && row.utcDay === day && row.questId === questId)) {
    return { success: true as const, alreadyComplete: true as const, quests: await getQuestState(userId) };
  }
  memory.quests.push({ userId, utcDay: day, questId });
  await withDb(async (db) => {
    await db.insert(charityQuestProgress).values({ userId, utcDay: day, questId });
    return true;
  }, false);
  const earned = await earnImpactPoints({
    userId,
    source: quest.source === "wheel" ? "quest" : quest.source,
    sourceRef: `quest:${userId}:${day}:${questId}`,
  });
  return { success: true as const, earned, quests: await getQuestState(userId) };
}

export async function getQuestState(userId: number | null) {
  const day = utcDayStamp();
  const done = new Set(memory.quests.filter((row) => row.userId === userId && row.utcDay === day).map((row) => row.questId));
  const items = DAILY_GOOD_DEED_QUESTS.map((quest, index) => ({
    ...quest,
    step: index + 1,
    complete: userId ? done.has(quest.id) : false,
    locked: index > 0 && userId ? !done.has(DAILY_GOOD_DEED_QUESTS[index - 1].id) : index > 0,
  }));
  return {
    day,
    items,
    complete: items.every((item) => item.complete),
  };
}

export async function castMonthVote(userId: number, causeId: string) {
  if (!isCommunityCauseId(causeId)) return { success: false as const, message: "Unknown community cause." };
  const month = utcMonthStamp();
  const existing = memory.votes.find((row) => row.userId === userId && row.utcMonth === month);
  if (existing) existing.causeId = causeId;
  else memory.votes.push({ userId, utcMonth: month, causeId });
  await withDb(async (db) => {
    await db.insert(charityMonthVotes).values({ userId, utcMonth: month, causeId }).onDuplicateKeyUpdate({ set: { causeId } });
    return true;
  }, false);
  return { success: true as const, board: await getMonthVoteBoard() };
}

export async function applyVoteHubCharityPicks(picks: Array<{ causeId: string; votes: number }>) {
  const month = utcMonthStamp();
  memory.votes = memory.votes.filter((row) => row.utcMonth !== month || row.userId > 0);
  for (const pick of picks) {
    if (!isCommunityCauseId(pick.causeId)) continue;
    for (let i = 0; i < Math.max(0, Math.floor(pick.votes)); i += 1) {
      memory.votes.push({ userId: -(i + 1) * 1000 - pick.causeId.length, utcMonth: month, causeId: pick.causeId });
    }
  }
  return getMonthVoteBoard();
}

export async function getMonthVoteBoard() {
  const month = utcMonthStamp();
  if (memory.votes.filter((row) => row.utcMonth === month).length === 0) {
    const rows = await withDb(async (db) => db.select().from(charityMonthVotes).where(eq(charityMonthVotes.utcMonth, month)), []);
    for (const row of rows) {
      if (!memory.votes.some((vote) => vote.userId === row.userId && vote.utcMonth === row.utcMonth)) {
        memory.votes.push({ userId: row.userId, utcMonth: row.utcMonth, causeId: row.causeId });
      }
    }
  }
  const votes = memory.votes.filter((row) => row.utcMonth === month);
  return {
    month,
    causes: COMMUNITY_CAUSES,
    ...tallyCharityPicks(votes),
    hook: charityVoteHubHook(false),
  };
}

export async function useStreakFreeze(userId: number) {
  const profile = await loadProfile(userId);
  const week = utcWeekStamp();
  if (!profile.freezeAvailable || profile.freezeUsedWeek === week) {
    return { success: false as const, message: "No streak freeze is ready. Earn one by keeping a giving streak.", freezeAvailable: false };
  }
  profile.freezeAvailable = true;
  await saveProfile(profile);
  return { success: true as const, freezeAvailable: true, streak: profile.streak, note: "The freeze applies automatically if you miss one giving day." };
}

export async function donateWin(userId: number, winRef: string) {
  return earnImpactPoints({
    userId,
    source: "donate-win",
    sourceRef: `donate:${userId}:${winRef}`.slice(0, 96),
  });
}

export async function addCompanyReceipt(input: {
  adminId: number;
  title: string;
  destination: string;
  amountNote: string;
  photoUrl: string;
  notes?: string;
}) {
  if (!/^https:\/\//i.test(input.photoUrl)) {
    return { success: false as const, message: "Receipt photos must use an HTTPS URL." };
  }
  const row: ReceiptRow = {
    id: memory.nextReceiptId++,
    title: input.title.slice(0, 200),
    destination: input.destination.slice(0, 200),
    amountNote: input.amountNote.slice(0, 120),
    photoUrl: input.photoUrl.slice(0, 1000),
    notes: input.notes?.slice(0, 2000) ?? null,
    enteredBy: input.adminId,
    createdAt: new Date(),
  };
  memory.receipts.unshift(row);
  await withDb(async (db) => {
    await db.insert(charityCompanyReceipts).values({
      title: row.title,
      destination: row.destination,
      amountNote: row.amountNote,
      photoUrl: row.photoUrl,
      notes: row.notes,
      enteredBy: row.enteredBy,
    });
    return true;
  }, false);
  return { success: true as const, receipt: row };
}

export async function listCompanyReceipts() {
  if (memory.receipts.length === 0) {
    const rows = await withDb(async (db) => db.select().from(charityCompanyReceipts).orderBy(desc(charityCompanyReceipts.createdAt)).limit(50), []);
    memory.receipts = rows.map((row) => ({
      id: row.id,
      title: row.title,
      destination: row.destination,
      amountNote: row.amountNote,
      photoUrl: row.photoUrl,
      notes: row.notes,
      enteredBy: row.enteredBy,
      createdAt: row.createdAt,
    }));
  }
  return memory.receipts;
}

async function questsCompleteToday(userId: number) {
  const state = await getQuestState(userId);
  return state.complete;
}

export async function getImpactProfile(userId: number) {
  await hydrateLedger();
  const profile = await loadProfile(userId);
  const month = utcMonthStamp();
  const potPoints = potForMonth(month);
  const badges = badgesForProgress({
    lifetimePoints: profile.lifetimePoints,
    streak: profile.streak,
    freezeUsed: Boolean(profile.freezeUsedWeek),
    questsComplete: await questsCompleteToday(userId),
    wheelSpun: profile.wheelDay === utcDayStamp(),
    matchHourEarned: memory.ledger.some((row) => row.userId === userId && row.matchHour),
    raidContributed: memory.raids.some((row) => row.userId === userId && row.points > 0),
    potPoints,
  });
  return {
    userId,
    handle: profile.handle,
    lifetimePoints: profile.lifetimePoints,
    monthPoints: profile.monthPoints,
    streak: profile.streak,
    freezeAvailable: profile.freezeAvailable,
    lastGiveDay: profile.lastGiveDay,
    wheelMultiplierBps: profile.wheelDay === utcDayStamp() ? profile.wheelMultiplierBps : 10_000,
    wheelSpunToday: profile.wheelDay === utcDayStamp(),
    teamId: profile.teamId,
    level: impactLevelFor(profile.lifetimePoints),
    badges: CHARITY_BADGES.filter((badge) => badges.includes(badge.id)),
    disclaimer: CHARITY_FULL_CIRCLE_DISCLAIMER,
  };
}

export async function getCommunityMeter() {
  await hydrateLedger();
  const month = utcMonthStamp();
  const pot = communityPotProgress(potForMonth(month));
  const match = await getMatchHourState();
  const vote = await getMonthVoteBoard();
  return {
    month,
    pot,
    matchHour: match,
    vote,
    disclaimer: CHARITY_FULL_CIRCLE_DISCLAIMER,
    goalHit: pot.unlockedCount > 0,
  };
}

export async function getWeeklyLeaderboard() {
  await hydrateLedger();
  const week = utcWeekStamp();
  const weekDays = new Set<string>();
  const now = new Date();
  for (let i = 0; i < 7; i += 1) {
    weekDays.add(utcDayStamp(new Date(now.getTime() - i * 86_400_000)));
  }
  const byUser = new Map<number, number>();
  for (const row of memory.ledger) {
    if (!weekDays.has(row.utcDay) && utcWeekStamp(row.createdAt) !== week) continue;
    byUser.set(row.userId, (byUser.get(row.userId) ?? 0) + row.awardedPoints);
  }
  const individuals = [...byUser.entries()]
    .map(([userId, points]) => ({
      userId,
      handle: memory.profiles.get(userId)?.handle || `player-${userId}`,
      points,
      level: impactLevelFor(memory.profiles.get(userId)?.lifetimePoints ?? points),
    }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 20)
    .map((row, index) => ({ rank: index + 1, ...row }));
  const teams = (await getRaidBoard()).teams;
  return { week, individuals, teams, disclaimer: CHARITY_FULL_CIRCLE_DISCLAIMER };
}

export async function getPublicImpactPage() {
  await hydrateLedger();
  const meter = await getCommunityMeter();
  const receipts = await listCompanyReceipts();
  const bySource = new Map<string, number>();
  for (const row of memory.ledger) {
    bySource.set(row.source, (bySource.get(row.source) ?? 0) + row.awardedPoints);
  }
  const destinations = meter.vote.ranked.map((cause) => ({
    causeId: cause.causeId,
    name: cause.name,
    votes: cause.votes,
    modeled: meter.pot.tiers.map((tier) => `${tier.units} ${tier.unit}`).join(" · "),
  }));
  return {
    totals: {
      lifetimePoints: memory.ledger.reduce((sum, row) => sum + row.awardedPoints, 0),
      monthPoints: meter.pot.pot,
      contributors: new Set(memory.ledger.map((row) => row.userId)).size,
      receipts: receipts.length,
    },
    bySource: [...bySource.entries()].map(([source, points]) => ({ source, points })),
    destinations,
    receipts,
    meter,
    leaderboard: await getWeeklyLeaderboard(),
    disclaimer: CHARITY_FULL_CIRCLE_DISCLAIMER,
    companyNote: "Actual donations are made by the company. Impact Points are community recognition and are not tax-deductible.",
  };
}

export async function noteGameWin(userId: number, game: string, won: boolean, nonce: string | number) {
  const drip = gameWinDrip(won);
  if (drip <= 0) return { success: true as const, awarded: 0 };
  return safeEarnImpact({
    userId,
    source: "game-win",
    sourceRef: `game:${userId}:${game}:${nonce}`.slice(0, 96),
    basePoints: drip,
  });
}

export async function noteShopOrder(userId: number, orderRef: string, totalSky444t: number) {
  return safeEarnImpact({
    userId,
    source: "shop-order",
    sourceRef: `shop:${userId}:${orderRef}`.slice(0, 96),
    basePoints: shopImpactPoints(totalSky444t),
  });
}

export async function noteTipRoundUp(userId: number, tipRef: string, amount: number, roundUpEnabled = true) {
  const points = tipRoundUpImpact(amount, roundUpEnabled);
  if (points <= 0) return { success: true as const, awarded: 0 };
  return safeEarnImpact({
    userId,
    source: "tip-roundup",
    sourceRef: `tip:${userId}:${tipRef}`.slice(0, 96),
    basePoints: points,
  });
}

export async function noteSchoolLesson(userId: number, lessonId: string) {
  return safeEarnImpact({
    userId,
    source: "school-lesson",
    sourceRef: `lesson:${userId}:${lessonId}`.slice(0, 96),
  });
}

export async function notePulsePost(userId: number, postId: string | number) {
  const posted = await safeEarnImpact({
    userId,
    source: "pulse-post",
    sourceRef: `pulse:${userId}:${postId}`.slice(0, 96),
  });
  const profile = await loadProfile(userId);
  if (profile.streak >= 2) {
    await safeEarnImpact({
      userId,
      source: "pulse-streak",
      sourceRef: `pulse-streak:${userId}:${utcDayStamp()}`,
    });
  }
  return posted;
}
