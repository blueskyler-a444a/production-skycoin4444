import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import {
  casualPlayProfiles,
  casualPlayRewards,
  casualPlayRuns,
  casualPlayScores,
} from "../drizzle/schema-extended";
import {
  CASUAL_ACHIEVEMENTS,
  CASUAL_DEMO_CHIP_CAP,
  CASUAL_DEMO_CHIP_REFILL,
  CASUAL_DEMO_CHIP_START,
  CASUAL_GAMES,
  CASUAL_REWARD_DAILY_CAP,
  CASUAL_SUBMIT_MAX_PER_WINDOW,
  CASUAL_SUBMIT_WINDOW_MS,
  casualGameById,
  dailyChallengeSeed,
  demoChipsForRun,
  isCasualGameId,
  rewardForScore,
  validateCasualScore,
  weekStamp,
  type CasualAchievementId,
  type CasualGameId,
} from "@shared/casual-play";
import { utcDayStamp } from "@shared/gaming-fairness";
import { creditSandboxAmount } from "./ecosystem-pillars-store";

type Identity = {
  key: string;
  userId: number | null;
  guestId: string | null;
  displayName: string;
};

type RunRow = {
  id: string;
  gameId: string;
  userId: number | null;
  guestId: string | null;
  displayName: string;
  seed: number;
  daily: boolean;
  dayStamp: string;
  startedAt: Date;
  submittedAt: Date | null;
  score: number | null;
  durationMs: number | null;
  combo: number | null;
  moves: number | null;
};

type ScoreRow = {
  runId: string;
  gameId: string;
  userId: number | null;
  guestId: string | null;
  displayName: string;
  score: number;
  combo: number;
  daily: boolean;
  dayStamp: string;
  weekStamp: string;
  createdAt: Date;
};

type ProfileRow = {
  identityKey: string;
  userId: number | null;
  guestId: string | null;
  displayName: string;
  currentStreak: number;
  bestStreak: number;
  lastPlayDay: string | null;
  bestsJson: string;
  achievementsJson: string;
  gamesPlayedJson: string;
  charityXp: number;
  demoChips: number;
};

const memory = {
  runs: new Map<string, RunRow>(),
  scores: [] as ScoreRow[],
  profiles: new Map<string, ProfileRow>(),
  rewards: [] as Array<{ userId: number; runId: string; dayStamp: string; sky444t: number; charityXp: number }>,
  submits: new Map<string, number[]>(),
};

let fallbackSecret: string | null = null;

function signingSecret() {
  const secret = process.env.JWT_SECRET ?? "";
  if (secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is required to sign Quick Play guest tokens.");
  }
  if (!fallbackSecret) fallbackSecret = randomBytes(32).toString("hex");
  return fallbackSecret;
}

function signPayload(payload: string) {
  return createHmac("sha256", signingSecret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function issueCasualGuestToken(guestId: string, expiresAt: Date) {
  const payload = Buffer.from(JSON.stringify({ guestId, exp: expiresAt.getTime() }), "utf8").toString("base64url");
  return `${payload}.${signPayload(payload)}`;
}

export function verifyCasualGuestToken(token: string): { guestId: string } | null {
  if (typeof token !== "string" || token.length < 20 || token.length > 512) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, signPayload(payload))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { guestId?: string; exp?: number };
    if (!parsed.guestId || parsed.guestId.length < 8 || parsed.guestId.length > 64) return null;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { guestId: parsed.guestId };
  } catch {
    return null;
  }
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

function emptyProfile(identity: Identity): ProfileRow {
  return {
    identityKey: identity.key,
    userId: identity.userId,
    guestId: identity.guestId,
    displayName: identity.displayName,
    currentStreak: 0,
    bestStreak: 0,
    lastPlayDay: null,
    bestsJson: "{}",
    achievementsJson: "[]",
    gamesPlayedJson: "[]",
    charityXp: 0,
    demoChips: CASUAL_DEMO_CHIP_START,
  };
}

export function startCasualGuest() {
  const guestId = nanoid(21);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return {
    token: issueCasualGuestToken(guestId, expiresAt),
    guestId,
    displayName: `Guest-${guestId.slice(0, 4)}`,
    expiresAt: expiresAt.toISOString(),
  };
}

export function resolveCasualIdentity(input: {
  userId?: number | null;
  displayName?: string | null;
  guestToken?: string | null;
}): Identity | { error: string } {
  if (input.userId) {
    return {
      key: `user:${input.userId}`,
      userId: input.userId,
      guestId: null,
      displayName: (input.displayName || `Player ${input.userId}`).slice(0, 80),
    };
  }
  if (!input.guestToken) return { error: "Start a guest session or sign in to save scores." };
  const verified = verifyCasualGuestToken(input.guestToken);
  if (!verified) return { error: "Guest session expired. Refresh Quick Play and try again." };
  return {
    key: `guest:${verified.guestId}`,
    userId: null,
    guestId: verified.guestId,
    displayName: `Guest-${verified.guestId.slice(0, 4)}`,
  };
}

async function loadProfile(identity: Identity): Promise<ProfileRow> {
  const cached = memory.profiles.get(identity.key);
  if (cached) return cached;
  const row = await withDb(async (db) => {
    const [found] = await db.select().from(casualPlayProfiles).where(eq(casualPlayProfiles.identityKey, identity.key)).limit(1);
    return found ?? null;
  }, null);
  const profile = row
    ? {
        identityKey: row.identityKey,
        userId: row.userId ?? null,
        guestId: row.guestId ?? null,
        displayName: row.displayName,
        currentStreak: row.currentStreak,
        bestStreak: row.bestStreak,
        lastPlayDay: row.lastPlayDay ?? null,
        bestsJson: row.bestsJson,
        achievementsJson: row.achievementsJson,
        gamesPlayedJson: row.gamesPlayedJson,
        charityXp: row.charityXp,
        demoChips: row.demoChips ?? CASUAL_DEMO_CHIP_START,
      }
    : emptyProfile(identity);
  memory.profiles.set(identity.key, profile);
  return profile;
}

async function saveProfile(profile: ProfileRow) {
  memory.profiles.set(profile.identityKey, profile);
  await withDb(async (db) => {
    await db.insert(casualPlayProfiles).values(profile).onDuplicateKeyUpdate({
      set: {
        displayName: profile.displayName,
        currentStreak: profile.currentStreak,
        bestStreak: profile.bestStreak,
        lastPlayDay: profile.lastPlayDay,
        bestsJson: profile.bestsJson,
        achievementsJson: profile.achievementsJson,
        gamesPlayedJson: profile.gamesPlayedJson,
        charityXp: profile.charityXp,
        demoChips: profile.demoChips,
      },
    });
    return true;
  }, true);
}

function rateLimit(identityKey: string) {
  const now = Date.now();
  const stamps = (memory.submits.get(identityKey) ?? []).filter((stamp) => now - stamp < CASUAL_SUBMIT_WINDOW_MS);
  if (stamps.length >= CASUAL_SUBMIT_MAX_PER_WINDOW) return false;
  stamps.push(now);
  memory.submits.set(identityKey, stamps);
  return true;
}

export async function startCasualRun(input: {
  gameId: string;
  daily?: boolean;
  identity: Identity;
}) {
  if (!isCasualGameId(input.gameId)) return { success: false as const, message: "Unknown game." };
  const day = utcDayStamp();
  const daily = Boolean(input.daily);
  const seed = daily ? dailyChallengeSeed(input.gameId, day) : (Math.floor(Math.random() * 0xffffffff) >>> 0);
  const run: RunRow = {
    id: nanoid(21),
    gameId: input.gameId,
    userId: input.identity.userId,
    guestId: input.identity.guestId,
    displayName: input.identity.displayName,
    seed,
    daily,
    dayStamp: day,
    startedAt: new Date(),
    submittedAt: null,
    score: null,
    durationMs: null,
    combo: null,
    moves: null,
  };
  memory.runs.set(run.id, run);
  await withDb(async (db) => {
    await db.insert(casualPlayRuns).values(run);
    return true;
  }, true);
  return {
    success: true as const,
    runId: run.id,
    seed: run.seed,
    daily: run.daily,
    dayStamp: run.dayStamp,
    startedAt: run.startedAt.toISOString(),
  };
}

function unlockAchievements(profile: ProfileRow, input: {
  gameId: CasualGameId;
  score: number;
  combo: number;
  daily: boolean;
  beatBest: boolean;
}) {
  const unlocked = new Set(parseJson<string[]>(profile.achievementsJson, []));
  const games = new Set(parseJson<string[]>(profile.gamesPlayedJson, []));
  games.add(input.gameId);
  const grant = (id: CasualAchievementId) => unlocked.add(id);
  grant("first-run");
  if (input.combo >= 8) grant("combo-8");
  if (input.daily) grant("daily-clear");
  if (profile.currentStreak >= 3) grant("streak-3");
  if (games.size >= 4) grant("play-four");
  if (games.size >= CASUAL_GAMES.length) grant("play-all");
  if (input.beatBest) grant("personal-best");
  const game = casualGameById(input.gameId);
  if (game && input.score >= game.milestone) grant("milestone");
  profile.gamesPlayedJson = JSON.stringify([...games]);
  profile.achievementsJson = JSON.stringify([...unlocked]);
  return [...unlocked]
    .map((id) => CASUAL_ACHIEVEMENTS.find((item) => item.id === id))
    .filter((item): item is (typeof CASUAL_ACHIEVEMENTS)[number] => Boolean(item));
}

export async function submitCasualScore(input: {
  runId: string;
  score: number;
  durationMs: number;
  combo: number;
  moves: number;
  identity: Identity;
}) {
  if (!rateLimit(input.identity.key)) {
    return { success: false as const, message: "Too many score submissions. Wait a bit and try again." };
  }
  const run = memory.runs.get(input.runId) ?? await withDb(async (db) => {
    const [row] = await db.select().from(casualPlayRuns).where(eq(casualPlayRuns.id, input.runId)).limit(1);
    if (!row) return null;
    return {
      id: row.id,
      gameId: row.gameId,
      userId: row.userId ?? null,
      guestId: row.guestId ?? null,
      displayName: row.displayName,
      seed: row.seed,
      daily: Boolean(row.daily),
      dayStamp: row.dayStamp,
      startedAt: row.startedAt,
      submittedAt: row.submittedAt ?? null,
      score: row.score ?? null,
      durationMs: row.durationMs ?? null,
      combo: row.combo ?? null,
      moves: row.moves ?? null,
    } satisfies RunRow;
  }, null);
  if (!run) return { success: false as const, message: "Unknown run." };
  if (run.submittedAt) return { success: false as const, message: "This run was already submitted." };
  if (run.userId !== input.identity.userId || run.guestId !== input.identity.guestId) {
    return { success: false as const, message: "This run belongs to another player." };
  }
  const elapsed = Date.now() - run.startedAt.getTime();
  const durationMs = Math.min(input.durationMs, Math.max(0, elapsed + 1500));
  const check = validateCasualScore({
    gameId: run.gameId,
    score: input.score,
    durationMs,
    combo: input.combo,
    moves: input.moves,
  });
  if (!check.ok) return { success: false as const, message: check.reason };
  if (elapsed + 2000 < Math.min(input.durationMs, casualGameById(run.gameId)?.minDurationMs ?? 0) && input.score > 0) {
    return { success: false as const, message: "Run finished too quickly for that score." };
  }

  run.submittedAt = new Date();
  run.score = input.score;
  run.durationMs = durationMs;
  run.combo = input.combo;
  run.moves = input.moves;
  memory.runs.set(run.id, run);

  const scoreRow: ScoreRow = {
    runId: run.id,
    gameId: run.gameId,
    userId: run.userId,
    guestId: run.guestId,
    displayName: run.displayName,
    score: input.score,
    combo: input.combo,
    daily: run.daily,
    dayStamp: run.dayStamp,
    weekStamp: weekStamp(),
    createdAt: new Date(),
  };
  memory.scores.push(scoreRow);

  await withDb(async (db) => {
    await db.update(casualPlayRuns).set({
      submittedAt: run.submittedAt,
      score: run.score,
      durationMs: run.durationMs,
      combo: run.combo,
      moves: run.moves,
    }).where(eq(casualPlayRuns.id, run.id));
    await db.insert(casualPlayScores).values(scoreRow);
    return true;
  }, true);

  const profile = await loadProfile(input.identity);
  const day = utcDayStamp();
  if (profile.lastPlayDay === day) {
    profile.currentStreak = Math.max(1, profile.currentStreak);
  } else if (profile.lastPlayDay && daysBetween(profile.lastPlayDay, day) === 1) {
    profile.currentStreak += 1;
  } else {
    profile.currentStreak = 1;
  }
  profile.bestStreak = Math.max(profile.bestStreak, profile.currentStreak);
  profile.lastPlayDay = day;
  profile.displayName = input.identity.displayName;
  const bests = parseJson<Record<string, number>>(profile.bestsJson, {});
  const previousBest = bests[run.gameId] ?? 0;
  const beatBest = input.score > previousBest;
  if (beatBest) bests[run.gameId] = input.score;
  profile.bestsJson = JSON.stringify(bests);

  const reward = rewardForScore(run.gameId, input.score, run.daily);
  profile.charityXp += reward.charityXp;
  const chipsEarned = demoChipsForRun({
    score: input.score,
    daily: run.daily,
    streak: profile.currentStreak,
    beatBest,
  });
  profile.demoChips = Math.min(CASUAL_DEMO_CHIP_CAP, profile.demoChips + chipsEarned);
  const achievements = unlockAchievements(profile, {
    gameId: run.gameId as CasualGameId,
    score: input.score,
    combo: input.combo,
    daily: run.daily,
    beatBest,
  });
  await saveProfile(profile);

  let sky444t = 0;
  let alreadyCapped = false;
  if (input.identity.userId && reward.sky444t > 0) {
    const todayRewards = memory.rewards.filter((row) => row.userId === input.identity.userId && row.dayStamp === day);
    const dbToday = await withDb(async (db) => {
      const rows = await db.select().from(casualPlayRewards).where(and(eq(casualPlayRewards.userId, input.identity.userId!), eq(casualPlayRewards.dayStamp, day)));
      return rows.reduce((sum, row) => sum + row.sky444t, 0);
    }, todayRewards.reduce((sum, row) => sum + row.sky444t, 0));
    const grantedToday = Math.max(dbToday, todayRewards.reduce((sum, row) => sum + row.sky444t, 0));
    const room = Math.max(0, CASUAL_REWARD_DAILY_CAP - grantedToday);
    sky444t = Math.min(reward.sky444t, room);
    alreadyCapped = room === 0;
    if (sky444t > 0) {
      const credited = await creditSandboxAmount(input.identity.userId, sky444t, "casualPlayScore", `casual:${run.id}`);
      if (!credited.success) sky444t = 0;
    }
    const rewardRow = { userId: input.identity.userId, runId: run.id, dayStamp: day, sky444t, charityXp: reward.charityXp };
    memory.rewards.push(rewardRow);
    await withDb(async (db) => {
      await db.insert(casualPlayRewards).values(rewardRow);
      return true;
    }, true);
  }

  return {
    success: true as const,
    score: input.score,
    personalBest: bests[run.gameId] ?? input.score,
    beatBest,
    streak: profile.currentStreak,
    achievements,
    charityXp: reward.charityXp,
    sky444t,
    demoChips: profile.demoChips,
    chipsEarned,
    rewardCapped: alreadyCapped,
    guest: !input.identity.userId,
    signInToSave: !input.identity.userId && beatBest,
  };
}

export async function refillCasualDemoChips(identity: Identity) {
  const profile = await loadProfile(identity);
  if (profile.demoChips >= CASUAL_DEMO_CHIP_REFILL) {
    return { success: true as const, demoChips: profile.demoChips, refilled: false };
  }
  profile.demoChips = CASUAL_DEMO_CHIP_REFILL;
  await saveProfile(profile);
  return { success: true as const, demoChips: profile.demoChips, refilled: true };
}

export async function listCasualLeaderboard(input: {
  gameId: string;
  period: "daily" | "weekly" | "all";
  limit?: number;
}) {
  if (!isCasualGameId(input.gameId)) return [];
  const limit = Math.min(50, Math.max(1, input.limit ?? 20));
  const day = utcDayStamp();
  const week = weekStamp();
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(casualPlayScores).where(eq(casualPlayScores.gameId, input.gameId)).orderBy(desc(casualPlayScores.score)).limit(200);
    return rows;
  }, [] as Array<typeof casualPlayScores.$inferSelect>);
  const source = dbRows.length > 0
    ? dbRows.map((row) => ({
        displayName: row.displayName,
        score: row.score,
        combo: row.combo,
        dayStamp: row.dayStamp,
        weekStamp: row.weekStamp,
        daily: Boolean(row.daily),
      }))
    : memory.scores.filter((row) => row.gameId === input.gameId);
  const filtered = source.filter((row) => {
    if (input.period === "daily") return row.dayStamp === day;
    if (input.period === "weekly") return row.weekStamp === week;
    return true;
  });
  const bestByName = new Map<string, { displayName: string; score: number; combo: number }>();
  for (const row of filtered) {
    const current = bestByName.get(row.displayName);
    if (!current || row.score > current.score) {
      bestByName.set(row.displayName, { displayName: row.displayName, score: row.score, combo: row.combo });
    }
  }
  return [...bestByName.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((row, index) => ({ rank: index + 1, ...row }));
}

export async function getCasualProfile(identity: Identity | null) {
  if (!identity) {
    return {
      streak: 0,
      bestStreak: 0,
      bests: {} as Record<string, number>,
      achievements: [] as typeof CASUAL_ACHIEVEMENTS[number][],
      gamesPlayed: [] as string[],
      charityXp: 0,
      demoChips: CASUAL_DEMO_CHIP_START,
    };
  }
  const profile = await loadProfile(identity);
  const unlocked = new Set(parseJson<string[]>(profile.achievementsJson, []));
  return {
    streak: profile.currentStreak,
    bestStreak: profile.bestStreak,
    bests: parseJson<Record<string, number>>(profile.bestsJson, {}),
    achievements: CASUAL_ACHIEVEMENTS.filter((item) => unlocked.has(item.id)),
    gamesPlayed: parseJson<string[]>(profile.gamesPlayedJson, []),
    charityXp: profile.charityXp,
    demoChips: profile.demoChips,
  };
}

export function resetCasualPlayMemoryForTests() {
  memory.runs.clear();
  memory.scores = [];
  memory.profiles.clear();
  memory.rewards = [];
  memory.submits.clear();
}
