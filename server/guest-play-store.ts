import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import {
  guestPlayJackpot,
  guestPlayProgressClaims,
  guestPlayRounds,
  guestPlaySessions,
  guestPlayTicker,
} from "../drizzle/schema-extended";
import {
  GUEST_PLAY_CHIP_CAP,
  GUEST_PLAY_DEFAULT_DAILY_CAP,
  GUEST_PLAY_DEFAULT_SESSION_MINUTES,
  GUEST_PLAY_DISCLAIMER,
  GUEST_PLAY_JACKPOT_SEED,
  GUEST_PLAY_MAX_WAGER,
  GUEST_PLAY_RESPONSIBLE,
  GUEST_PLAY_STARTING_CHIPS,
  GUEST_PLAY_TTL_MS,
  clampGuestWager,
  grantGuestChipRefill,
  guestHandleFromNonce,
  guestNeedsChipRefill,
  guestPayout,
  isGuestPlayGame,
  nearMissNote,
  refillGuestChips,
  resolveGuestCoin,
  resolveGuestCrash,
  resolveGuestDailyWheel,
  resolveGuestDice,
  resolveGuestHighLow,
  resolveGuestPlinko,
  resolveGuestRaffle,
  resolveGuestRoulette,
  resolveGuestSlots,
  resolveGuestWheel,
  type GuestPlayGame,
} from "@shared/guest-play";
import { sanitizePublicTickerItems } from "@shared/public-ticker";
import {
  buildShoe,
  dealBlackjack,
  doubleBlackjack,
  emptyTable,
  hitBlackjack,
  playDealer,
  publicBlackjackView,
  settleBlackjackTable,
  shuffleShoe,
  splitBlackjack,
  standBlackjack,
  type BlackjackTable,
} from "@shared/guest-blackjack";
import { utcDayStamp } from "@shared/gaming-fairness";
import { crashMultiplierAt, crashPointFromDigest, digestToRoll } from "@shared/sprint81-fair";
import { arcadeDigest, createArcadeSeed, hashArcadeSeed } from "./sprint81-crypto";
import { issueGuestToken, verifyGuestToken } from "./guest-sandbox-store";
import { rateLimiter } from "./scaling-config";
import { migrateGuestArcadeProgress } from "./engagement-store";
import { getUserSky444tBalance } from "./ecosystem-pillars-store";

type Limits = { dailyCap: number; sessionMinutes: number };
export type SessionRow = {
  nonce: string;
  handle: string;
  chips: number;
  refillDay: string | null;
  plays: number;
  wins: number;
  streak: number;
  bestStreak: number;
  gamesJson: string | null;
  achievementsJson: string | null;
  limitsJson: string | null;
  blackjackJson: string | null;
  crashJson: string | null;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  seedNonce: number;
  dailyWagered: number;
  wagerDay: string | null;
  sessionStartedAt: Date;
  claimedByUserId: number | null;
  expiresAt: Date;
  createdAt: Date;
};
export type RoundRow = {
  id: string;
  nonce: string;
  handle: string;
  game: string;
  wager: number;
  payout: number;
  won: boolean;
  outcome: string;
  nearMiss: string | null;
  serverSeedHash: string;
  serverSeed: string;
  clientSeed: string;
  seedNonce: number;
  createdAt: Date;
};
type TickerRow = { id: string; handle: string; game: string; headline: string; payout: number; createdAt: Date };
type ClaimRow = { userId: number; nonce: string; streak: number; bestStreak: number; achievementsJson: string | null; claimedAt: Date };

const memory = {
  sessions: new Map<string, SessionRow>(),
  rounds: [] as RoundRow[],
  ticker: [] as TickerRow[],
  jackpot: GUEST_PLAY_JACKPOT_SEED,
  claims: new Map<number, ClaimRow>(),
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

export function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function limitsOf(row: SessionRow): Limits {
  return parseJson<Limits>(row.limitsJson, {
    dailyCap: GUEST_PLAY_DEFAULT_DAILY_CAP,
    sessionMinutes: GUEST_PLAY_DEFAULT_SESSION_MINUTES,
  });
}

export function publicSession(row: SessionRow, token?: string) {
  const today = utcDayStamp();
  const limits = limitsOf(row);
  const elapsedMin = Math.max(0, Math.floor((Date.now() - row.sessionStartedAt.getTime()) / 60_000));
  return {
    nonce: row.nonce,
    token: token ?? issueGuestToken(row.nonce, row.expiresAt),
    handle: row.handle,
    chips: row.chips,
    plays: row.plays,
    wins: row.wins,
    streak: row.streak,
    bestStreak: row.bestStreak,
    games: parseJson<string[]>(row.gamesJson, []),
    achievements: parseJson<string[]>(row.achievementsJson, []),
    limits,
    dailyWagered: row.wagerDay === today ? row.dailyWagered : 0,
    sessionMinutesElapsed: elapsedMin,
    sessionExpired: elapsedMin >= limits.sessionMinutes,
    refillDay: row.refillDay,
    serverSeedHash: row.serverSeedHash,
    clientSeed: row.clientSeed,
    seedNonce: row.seedNonce,
    blackjack: row.blackjackJson ? publicBlackjackView(parseJson<BlackjackTable>(row.blackjackJson, emptyTable())) : publicBlackjackView(emptyTable()),
    needsRefill: guestNeedsChipRefill(row.chips),
    dailyCapReached: (row.wagerDay === today ? row.dailyWagered : 0) >= limits.dailyCap,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    responsiblePlay: GUEST_PLAY_RESPONSIBLE,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function persistSession(row: SessionRow) {
  memory.sessions.set(row.nonce, row);
  await withDb(async (db) => {
    await db.insert(guestPlaySessions).values(row).onDuplicateKeyUpdate({
      set: {
        handle: row.handle,
        chips: row.chips,
        refillDay: row.refillDay,
        plays: row.plays,
        wins: row.wins,
        streak: row.streak,
        bestStreak: row.bestStreak,
        gamesJson: row.gamesJson,
        achievementsJson: row.achievementsJson,
        limitsJson: row.limitsJson,
        blackjackJson: row.blackjackJson,
        crashJson: row.crashJson,
        serverSeed: row.serverSeed,
        serverSeedHash: row.serverSeedHash,
        clientSeed: row.clientSeed,
        seedNonce: row.seedNonce,
        dailyWagered: row.dailyWagered,
        wagerDay: row.wagerDay,
        sessionStartedAt: row.sessionStartedAt,
        claimedByUserId: row.claimedByUserId,
        expiresAt: row.expiresAt,
      },
    });
    return true;
  }, false);
}

async function loadSession(nonce: string): Promise<SessionRow | null> {
  const cached = memory.sessions.get(nonce);
  if (cached) return cached;
  return withDb(async (db) => {
    const [row] = await db.select().from(guestPlaySessions).where(eq(guestPlaySessions.nonce, nonce)).limit(1);
    if (!row) return null;
    const mapped = row as SessionRow;
    memory.sessions.set(nonce, mapped);
    return mapped;
  }, null);
}

function applyDailyRefill(row: SessionRow) {
  const refill = refillGuestChips(row.chips, row.refillDay);
  row.chips = refill.chips;
  row.refillDay = refill.refillDay;
  const today = utcDayStamp();
  if (row.wagerDay !== today) {
    row.wagerDay = today;
    row.dailyWagered = 0;
  }
  return refill.refilled;
}

export function nextDigest(row: SessionRow, clientSeed?: string) {
  if (clientSeed) row.clientSeed = clientSeed.slice(0, 64);
  row.seedNonce += 1;
  const digest = arcadeDigest(row.serverSeed, row.clientSeed, row.seedNonce);
  return { digest, nonce: row.seedNonce, clientSeed: row.clientSeed, serverSeed: row.serverSeed, serverSeedHash: row.serverSeedHash };
}

export function shoeEntropy(row: SessionRow) {
  return [0, 1, 2, 3, 4, 5, 6, 7]
    .map((offset) => arcadeDigest(row.serverSeed, `${row.clientSeed}:shoe`, row.seedNonce + offset))
    .join("");
}

export function guardPlay(row: SessionRow, wager: number) {
  if (row.chips < 0) row.chips = 0;
  if (row.chips < wager) {
    return { success: false as const, message: "Not enough demo chips. Tap Refill 1,000 chips to keep playing." };
  }
  return null;
}

export function unlockAchievements(row: SessionRow, game: string, outcome: string) {
  const earned = new Set(parseJson<string[]>(row.achievementsJson, []));
  const games = new Set(parseJson<string[]>(row.gamesJson, []));
  games.add(game);
  row.gamesJson = JSON.stringify([...games]);
  if (game === "blackjack") earned.add("first-deal");
  if (outcome.includes("blackjack")) earned.add("natural-21");
  if (game === "video-poker" && !outcome.includes("none")) earned.add("poker-jacks");
  if (game === "roulette" && outcome.includes("straight")) earned.add("roulette-straight");
  if (row.streak >= 3) earned.add("hot-streak");
  if (games.size >= 5) earned.add("arcade-regular");
  row.achievementsJson = JSON.stringify([...earned]);
}

export async function bumpJackpot(amount: number) {
  memory.jackpot = Math.max(GUEST_PLAY_JACKPOT_SEED, memory.jackpot + amount);
  await withDb(async (db) => {
    const [row] = await db.select().from(guestPlayJackpot).where(eq(guestPlayJackpot.id, "charity")).limit(1);
    const meter = Math.max(GUEST_PLAY_JACKPOT_SEED, (row?.meter ?? GUEST_PLAY_JACKPOT_SEED) + amount);
    memory.jackpot = meter;
    await db.insert(guestPlayJackpot).values({ id: "charity", meter }).onDuplicateKeyUpdate({ set: { meter } });
    return meter;
  }, memory.jackpot);
}

export async function recordRound(row: SessionRow, round: RoundRow) {
  memory.rounds.push(round);
  if (memory.rounds.length > 400) memory.rounds.splice(0, memory.rounds.length - 400);
  await withDb(async (db) => {
    await db.insert(guestPlayRounds).values(round);
    return true;
  }, false);
  if (round.won && round.payout > 0) {
    const tick: TickerRow = {
      id: nanoid(16),
      handle: row.handle,
      game: round.game,
      headline: `${row.handle} just won ${round.payout} demo chips on ${round.game}`,
      payout: round.payout,
      createdAt: new Date(),
    };
    memory.ticker.push(tick);
    if (memory.ticker.length > 40) memory.ticker.splice(0, memory.ticker.length - 40);
    await withDb(async (db) => {
      await db.insert(guestPlayTicker).values(tick);
      return true;
    }, false);
  }
}

function guestPlayRetryMessage(retryAfterMs?: number) {
  const seconds = Math.max(1, Math.ceil((retryAfterMs ?? 1000) / 1000));
  return `Guest play is cooling down. Try again in ${seconds} second${seconds === 1 ? "" : "s"}.`;
}

function rateLimitGuest(nonce: string) {
  const result = rateLimiter.check(`guest:${nonce}`, "api:guest.play");
  if (!result.allowed) {
    return {
      success: false as const,
      message: guestPlayRetryMessage(result.retryAfterMs),
      retryAfterMs: result.retryAfterMs ?? 1000,
    };
  }
  return null;
}

export async function startGuestPlay(token?: string, clientSeed?: string) {
  const verified = token ? verifyGuestToken(token) : null;
  if (verified) {
    const existing = await loadSession(verified.nonce);
    if (existing && existing.expiresAt.getTime() > Date.now()) {
      applyDailyRefill(existing);
      await persistSession(existing);
      return publicSession(existing, token);
    }
  }
  const nonce = nanoid(24);
  const expiresAt = new Date(Date.now() + GUEST_PLAY_TTL_MS);
  const serverSeed = createArcadeSeed();
  const row: SessionRow = {
    nonce,
    handle: guestHandleFromNonce(nonce),
    chips: GUEST_PLAY_STARTING_CHIPS,
    refillDay: utcDayStamp(),
    plays: 0,
    wins: 0,
    streak: 0,
    bestStreak: 0,
    gamesJson: "[]",
    achievementsJson: "[]",
    limitsJson: JSON.stringify({ dailyCap: GUEST_PLAY_DEFAULT_DAILY_CAP, sessionMinutes: GUEST_PLAY_DEFAULT_SESSION_MINUTES }),
    blackjackJson: null,
    crashJson: null,
    serverSeed,
    serverSeedHash: hashArcadeSeed(serverSeed),
    clientSeed: (clientSeed || "guest-play").slice(0, 64),
    seedNonce: 0,
    dailyWagered: 0,
    wagerDay: utcDayStamp(),
    sessionStartedAt: new Date(),
    claimedByUserId: null,
    expiresAt,
    createdAt: new Date(),
  };
  await persistSession(row);
  return publicSession(row);
}

export async function getGuestPlayState(token: string) {
  const verified = verifyGuestToken(token);
  if (!verified) return { success: false as const, message: "Guest session expired. Refresh to keep playing." };
  const row = await loadSession(verified.nonce);
  if (!row) return { success: false as const, message: "Guest session expired. Refresh to keep playing." };
  applyDailyRefill(row);
  await persistSession(row);
  return { success: true as const, ...publicSession(row, token) };
}

export async function setGuestPlayLimits(token: string, input: { dailyCap?: number; sessionMinutes?: number }) {
  const state = await requireSession(token);
  if (!state.success) return state;
  const current = limitsOf(state.row);
  const dailyCap = Math.max(20, Math.min(500, Math.floor(input.dailyCap ?? current.dailyCap)));
  const sessionMinutes = Math.max(5, Math.min(120, Math.floor(input.sessionMinutes ?? current.sessionMinutes)));
  state.row.limitsJson = JSON.stringify({ dailyCap, sessionMinutes });
  await persistSession(state.row);
  return { success: true as const, ...publicSession(state.row, token) };
}

export async function requireSession(token: string, rateLimit = true) {
  const verified = verifyGuestToken(token);
  if (!verified) return { success: false as const, message: "Guest session expired. Refresh to keep playing." };
  const row = await loadSession(verified.nonce);
  if (!row || row.expiresAt.getTime() < Date.now()) return { success: false as const, message: "Guest session expired. Refresh to keep playing." };
  applyDailyRefill(row);
  if (rateLimit) {
    const limited = rateLimitGuest(verified.nonce);
    if (limited) {
      return {
        ...limited,
        chips: row.chips,
        table: publicBlackjackView(readTable(row)),
      };
    }
  }
  return { success: true as const, row };
}

type LiveGuestCrash = {
  roundId: string;
  wager: number;
  crashPoint: number;
  startedAt: number;
  autoCashout: number | null;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  seedNonce: number;
};

type CrashEnvelope = {
  liveCrash?: LiveGuestCrash | null;
  casino?: Record<string, unknown>;
};

function readCrashEnvelope(row: SessionRow): CrashEnvelope {
  if (!row.crashJson) return {};
  try {
    const parsed = JSON.parse(row.crashJson) as LiveGuestCrash & CrashEnvelope;
    if (parsed?.roundId && Number.isFinite(parsed.crashPoint) && Number.isFinite(parsed.startedAt)) {
      return { liveCrash: parsed };
    }
    if (parsed && (parsed.liveCrash || parsed.casino)) return parsed;
    return { casino: parsed as Record<string, unknown> };
  } catch {
    return {};
  }
}

function writeCrashEnvelope(row: SessionRow, envelope: CrashEnvelope) {
  if (!envelope.liveCrash && !envelope.casino) {
    row.crashJson = null;
    return;
  }
  row.crashJson = JSON.stringify(envelope);
}

export function readCasinoTables<T>(row: SessionRow, fallback: T): T {
  const casino = readCrashEnvelope(row).casino;
  return (casino as T | undefined) ?? fallback;
}

export function writeCasinoTables(row: SessionRow, casino: Record<string, unknown>) {
  const envelope = readCrashEnvelope(row);
  writeCrashEnvelope(row, { ...envelope, casino });
}

function readLiveCrash(row: SessionRow): LiveGuestCrash | null {
  const live = readCrashEnvelope(row).liveCrash;
  if (!live?.roundId || !Number.isFinite(live.crashPoint) || !Number.isFinite(live.startedAt)) return null;
  return live;
}

async function settleGuestCrash(row: SessionRow, live: LiveGuestCrash, cashoutAt: number | null) {
  const crashed = cashoutAt == null || cashoutAt >= live.crashPoint;
  const multiplier = crashed ? 0 : cashoutAt;
  const payout = crashed ? 0 : guestPayout(live.wager, multiplier);
  const won = !crashed && payout > 0;
  row.chips += payout;
  row.plays += 1;
  if (won) {
    row.wins += 1;
    row.streak += 1;
    row.bestStreak = Math.max(row.bestStreak, row.streak);
  } else {
    row.streak = 0;
  }
  const outcome = `crash:${live.crashPoint.toFixed(2)}:${crashed ? "bust" : multiplier.toFixed(2)}`;
  unlockAchievements(row, "crash", outcome);
  const nearMiss = nearMissNote("crash", outcome, won);
  writeCrashEnvelope(row, { casino: readCrashEnvelope(row).casino, liveCrash: null });
  const revealedSeed = live.serverSeed;
  const revealedHash = live.serverSeedHash;
  await persistSession(row);
  await bumpJackpot(1);
  await recordRound(row, {
    id: live.roundId,
    nonce: row.nonce,
    handle: row.handle,
    game: "crash",
    wager: live.wager,
    payout,
    won,
    outcome,
    nearMiss,
    serverSeedHash: revealedHash,
    serverSeed: revealedSeed,
    clientSeed: live.clientSeed,
    seedNonce: live.seedNonce,
    createdAt: new Date(),
  });
  row.serverSeed = createArcadeSeed();
  row.serverSeedHash = hashArcadeSeed(row.serverSeed);
  await persistSession(row);
  return {
    success: true as const,
    status: crashed ? "crashed" as const : "cashed" as const,
    crashed,
    crashPoint: live.crashPoint,
    cashoutAt: crashed ? 0 : multiplier,
    payout,
    won,
    wager: live.wager,
    chips: row.chips,
    streak: row.streak,
    nearMiss,
    serverSeed: revealedSeed,
    serverSeedHash: revealedHash,
    clientSeed: live.clientSeed,
    nonce: live.seedNonce,
    promptSignIn: won || row.streak >= 3,
    cashValue: 0,
    sky444t: 0,
    disclaimer: GUEST_PLAY_DISCLAIMER,
  };
}

export async function startGuestCrash(input: { token: string; wager: number; autoCashout?: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  if (readLiveCrash(row)) return { success: false as const, message: "Finish the live SkyCrash round before launching another." };
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  const blocked = guardPlay(row, wager);
  if (blocked) return blocked;
  const seeds = nextDigest(row, input.clientSeed);
  const crashPoint = crashPointFromDigest(seeds.digest);
  const autoCashout = input.autoCashout && input.autoCashout >= 1.01 ? Math.min(100, input.autoCashout) : null;
  row.chips -= wager;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  const live: LiveGuestCrash = {
    roundId: nanoid(16),
    wager,
    crashPoint,
    startedAt: Date.now(),
    autoCashout,
    serverSeed: seeds.serverSeed,
    serverSeedHash: seeds.serverSeedHash,
    clientSeed: seeds.clientSeed,
    seedNonce: seeds.nonce,
  };
  writeCrashEnvelope(row, { ...readCrashEnvelope(row), liveCrash: live });
  await persistSession(row);
  return {
    success: true as const,
    status: "live" as const,
    roundId: live.roundId,
    startedAt: live.startedAt,
    wager,
    chips: row.chips,
    serverSeedHash: live.serverSeedHash,
    clientSeed: live.clientSeed,
    nonce: live.seedNonce,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function getGuestCrashState(token: string) {
  const state = await requireSession(token, false);
  if (!state.success) return state;
  const row = state.row;
  const live = readLiveCrash(row);
  if (!live) return { success: true as const, status: "idle" as const, chips: row.chips };
  const elapsedMs = Math.max(0, Date.now() - live.startedAt);
  const multiplier = crashMultiplierAt(elapsedMs);
  if (multiplier >= live.crashPoint) return settleGuestCrash(row, live, null);
  if (live.autoCashout && multiplier >= live.autoCashout && live.autoCashout < live.crashPoint) {
    return settleGuestCrash(row, live, live.autoCashout);
  }
  return {
    success: true as const,
    status: "live" as const,
    roundId: live.roundId,
    multiplier,
    elapsedMs,
    startedAt: live.startedAt,
    wager: live.wager,
    chips: row.chips,
    serverSeedHash: live.serverSeedHash,
  };
}

export async function cashOutGuestCrash(token: string) {
  const state = await requireSession(token);
  if (!state.success) return state;
  const row = state.row;
  const live = readLiveCrash(row);
  if (!live) return { success: false as const, message: "Launch SkyCrash before cashing out." };
  const multiplier = crashMultiplierAt(Date.now() - live.startedAt);
  if (multiplier >= live.crashPoint) return settleGuestCrash(row, live, null);
  return settleGuestCrash(row, live, multiplier);
}

async function settleInstant(row: SessionRow, game: GuestPlayGame, wager: number, resolved: { outcome: string; won: boolean; payoutMultiplier: number }, seeds: ReturnType<typeof nextDigest>) {
  const payout = game === "plinko"
    ? guestPayout(wager, resolved.payoutMultiplier)
    : resolved.won ? guestPayout(wager, resolved.payoutMultiplier) : 0;
  row.chips = row.chips - wager + payout;
  row.plays += 1;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  if (resolved.won) {
    row.wins += 1;
    row.streak += 1;
    row.bestStreak = Math.max(row.bestStreak, row.streak);
  } else {
    row.streak = 0;
  }
  unlockAchievements(row, game, resolved.outcome);
  const nearMiss = nearMissNote(game, resolved.outcome, resolved.won);
  const revealedSeed = row.serverSeed;
  const revealedHash = row.serverSeedHash;
  await persistSession(row);
  await bumpJackpot(1);
  await recordRound(row, {
    id: nanoid(16),
    nonce: row.nonce,
    handle: row.handle,
    game,
    wager,
    payout,
    won: resolved.won,
    outcome: resolved.outcome,
    nearMiss,
    serverSeedHash: seeds.serverSeedHash,
    serverSeed: revealedSeed,
    clientSeed: seeds.clientSeed,
    seedNonce: seeds.nonce,
    createdAt: new Date(),
  });
  row.serverSeed = createArcadeSeed();
  row.serverSeedHash = hashArcadeSeed(row.serverSeed);
  await persistSession(row);
  return {
    ...resolved,
    success: true as const,
    game,
    wager,
    payout,
    won: resolved.won,
    outcome: resolved.outcome,
    nearMiss,
    chips: row.chips,
    streak: row.streak,
    bestStreak: row.bestStreak,
    serverSeedHash: revealedHash,
    serverSeed: revealedSeed,
    nextServerSeedHash: row.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    jackpot: memory.jackpot,
    promptSignIn: resolved.won || row.streak >= 3,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function playGuestGame(input: {
  token: string;
  game: string;
  wager?: number;
  pick?: string;
  risk?: string;
  rows?: number;
  cashoutAt?: number;
  clientSeed?: string;
}) {
  if (!isGuestPlayGame(input.game) || input.game === "blackjack") {
    return { success: false as const, message: "Unknown guest game." };
  }
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  if (input.game === "daily-wheel") {
    const today = utcDayStamp();
    const alreadyMemory = memory.rounds.find((round) => round.nonce === row.nonce && round.game === "daily-wheel" && utcDayStamp(round.createdAt) === today);
    const alreadyDb = await withDb(async (db) => {
      const rows = await db.select().from(guestPlayRounds).where(eq(guestPlayRounds.nonce, row.nonce));
      return rows.some((round) => round.game === "daily-wheel" && utcDayStamp(round.createdAt) === today);
    }, false);
    if (alreadyMemory || alreadyDb) return { success: false as const, message: "Today's guest Daily Wheel spin is already used.", alreadySpun: true as const };
  }
  const wager = input.game === "daily-wheel" ? 0 : clampGuestWager(input.wager ?? 5);
  if (input.game !== "daily-wheel" && wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50." };
  if (wager && wager > 0) {
    const blocked = guardPlay(row, wager);
    if (blocked) return blocked;
  }
  const seeds = nextDigest(row, input.clientSeed);
  const roll = digestToRoll(seeds.digest);
  let resolved: { outcome: string; won: boolean; payoutMultiplier: number } & Record<string, unknown>;
  if (input.game === "dice" || input.game === "charity-dice") resolved = resolveGuestDice(roll, input.pick);
  else if (input.game === "coinflip" || input.game === "charity-coinflip") resolved = resolveGuestCoin(roll, input.pick);
  else if (input.game === "charity-wheel") resolved = resolveGuestWheel(roll);
  else if (input.game === "charity-highlow") resolved = resolveGuestHighLow(roll, input.pick);
  else if (input.game === "charity-raffle") resolved = resolveGuestRaffle(roll);
  else if (input.game === "slots") resolved = resolveGuestSlots(seeds.digest);
  else if (input.game === "roulette") resolved = resolveGuestRoulette(roll, input.pick);
  else if (input.game === "crash") resolved = resolveGuestCrash(seeds.digest, input.cashoutAt ?? 2);
  else if (input.game === "plinko") resolved = resolveGuestPlinko(seeds.digest, input.risk ?? "medium", input.rows);
  else resolved = resolveGuestDailyWheel(roll);
  if (input.game === "daily-wheel") {
    const chipsWon = Number((resolved as { demoChips?: number }).demoChips ?? 12);
    row.chips = Math.min(GUEST_PLAY_CHIP_CAP, row.chips + chipsWon);
    row.plays += 1;
    row.wins += 1;
    row.streak += 1;
    row.bestStreak = Math.max(row.bestStreak, row.streak);
    unlockAchievements(row, "daily-wheel", resolved.outcome);
    await persistSession(row);
    await recordRound(row, {
      id: nanoid(16),
      nonce: row.nonce,
      handle: row.handle,
      game: "daily-wheel",
      wager: 0,
      payout: chipsWon,
      won: true,
      outcome: resolved.outcome,
      nearMiss: null,
      serverSeedHash: seeds.serverSeedHash,
      serverSeed: seeds.serverSeed,
      clientSeed: seeds.clientSeed,
      seedNonce: seeds.nonce,
      createdAt: new Date(),
    });
    row.serverSeed = createArcadeSeed();
    row.serverSeedHash = hashArcadeSeed(row.serverSeed);
    await persistSession(row);
    return {
      ...resolved,
      success: true as const,
      game: "daily-wheel",
      payout: chipsWon,
      won: true,
      chips: row.chips,
      streak: row.streak,
      promptSignIn: true,
      disclaimer: GUEST_PLAY_DISCLAIMER,
      cashValue: 0,
      sky444t: 0,
      serverSeed: seeds.serverSeed,
      serverSeedHash: seeds.serverSeedHash,
      clientSeed: seeds.clientSeed,
      nonce: seeds.nonce,
    };
  }
  return settleInstant(row, input.game, wager!, resolved, seeds);
}

function readTable(row: SessionRow): BlackjackTable {
  return parseJson<BlackjackTable>(row.blackjackJson, emptyTable());
}

async function finishBlackjack(row: SessionRow, table: BlackjackTable, seeds: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number }) {
  const settlements = settleBlackjackTable(table);
  const payout = settlements.reduce((sum, item) => sum + item.payout, 0);
  const wagered = settlements.reduce((sum, item) => sum + item.hand.wager, 0);
  const won = settlements.some((item) => item.outcome === "win" || item.outcome === "blackjack");
  const outcome = settlements.map((item) => item.outcome).join("+") || "lose";
  row.chips += payout;
  row.plays += 1;
  if (won) {
    row.wins += 1;
    row.streak += 1;
    row.bestStreak = Math.max(row.bestStreak, row.streak);
  } else if (!settlements.every((item) => item.outcome === "push")) {
    row.streak = 0;
  }
  unlockAchievements(row, "blackjack", outcome);
  row.blackjackJson = JSON.stringify(table);
  const nearMiss = nearMissNote("blackjack", outcome, won);
  await persistSession(row);
  await bumpJackpot(1);
  await recordRound(row, {
    id: nanoid(16),
    nonce: row.nonce,
    handle: row.handle,
    game: "blackjack",
    wager: wagered,
    payout,
    won,
    outcome: `blackjack:${outcome}`,
    nearMiss,
    serverSeedHash: seeds.serverSeedHash,
    serverSeed: seeds.serverSeed,
    clientSeed: seeds.clientSeed,
    seedNonce: seeds.nonce,
    createdAt: new Date(),
  });
  row.serverSeed = createArcadeSeed();
  row.serverSeedHash = hashArcadeSeed(row.serverSeed);
  await persistSession(row);
  return {
    success: true as const,
    table: publicBlackjackView(table),
    settlements,
    payout,
    won,
    chips: row.chips,
    streak: row.streak,
    nearMiss,
    promptSignIn: won || row.streak >= 3,
    serverSeed: seeds.serverSeed,
    serverSeedHash: seeds.serverSeedHash,
    nextServerSeedHash: row.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function dealGuestBlackjack(input: { token: string; wager: number; clientSeed?: string }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  let live = readTable(row);
  if (live.phase === "dealer") {
    live = playDealer(live);
    row.blackjackJson = JSON.stringify(live);
    await persistSession(row);
    if (live.phase === "settled") {
      return finishBlackjack(row, live, {
        serverSeed: row.serverSeed,
        serverSeedHash: row.serverSeedHash,
        clientSeed: row.clientSeed,
        nonce: row.seedNonce,
      });
    }
    live = readTable(row);
  }
  if (live.phase === "player") return { success: false as const, message: "Finish the current blackjack hand first.", table: publicBlackjackView(live), chips: row.chips };
  const wager = clampGuestWager(input.wager);
  if (wager == null) return { success: false as const, message: "Demo wager must be a whole chip amount between 1 and 50.", table: publicBlackjackView(live), chips: row.chips };
  const blocked = guardPlay(row, wager);
  if (blocked) return { ...blocked, table: publicBlackjackView(live), chips: row.chips };
  const seeds = nextDigest(row, input.clientSeed);
  const shoe = shuffleShoe(buildShoe(), shoeEntropy(row));
  const table = dealBlackjack(emptyTable(), shoe, wager);
  row.chips -= wager;
  row.dailyWagered += wager;
  row.wagerDay = utcDayStamp();
  row.blackjackJson = JSON.stringify(table);
  await persistSession(row);
  if (table.phase === "settled") {
    return finishBlackjack(row, table, seeds);
  }
  return {
    success: true as const,
    table: publicBlackjackView(table),
    chips: row.chips,
    serverSeedHash: seeds.serverSeedHash,
    clientSeed: seeds.clientSeed,
    nonce: seeds.nonce,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function actGuestBlackjack(input: { token: string; action: "hit" | "stand" | "double" | "split" }) {
  const state = await requireSession(input.token);
  if (!state.success) return state;
  const row = state.row;
  let table = readTable(row);
  if (table.phase === "dealer") {
    table = playDealer(table);
    row.blackjackJson = JSON.stringify(table);
    await persistSession(row);
    if (table.phase === "settled") {
      return finishBlackjack(row, table, {
        serverSeed: row.serverSeed,
        serverSeedHash: row.serverSeedHash,
        clientSeed: row.clientSeed,
        nonce: row.seedNonce,
      });
    }
  }
  if (table.phase !== "player") return { success: false as const, message: "Deal a blackjack hand first.", table: publicBlackjackView(table), chips: row.chips };
  try {
    if (input.action === "hit") table = hitBlackjack(table);
    if (input.action === "stand") table = standBlackjack(table);
    if (input.action === "double") {
      const hand = table.hands[table.activeHand];
      if (!hand || row.chips < hand.wager) return { success: false as const, message: "Not enough demo chips to double. Tap Refill 1,000 chips if you are broke.", table: publicBlackjackView(table), chips: row.chips };
      row.chips -= hand.wager;
      row.dailyWagered += hand.wager;
      table = doubleBlackjack(table);
    }
    if (input.action === "split") {
      const hand = table.hands[0];
      if (!hand || row.chips < hand.wager) return { success: false as const, message: "Not enough demo chips to split. Tap Refill 1,000 chips if you are broke.", table: publicBlackjackView(table), chips: row.chips };
      row.chips -= hand.wager;
      row.dailyWagered += hand.wager;
      table = splitBlackjack(table);
    }
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "That blackjack action is not available.", table: publicBlackjackView(readTable(row)), chips: row.chips };
  }
  row.blackjackJson = JSON.stringify(table);
  await persistSession(row);
  if (table.phase === "settled") {
    return finishBlackjack(row, table, {
      serverSeed: row.serverSeed,
      serverSeedHash: row.serverSeedHash,
      clientSeed: row.clientSeed,
      nonce: row.seedNonce,
    });
  }
  return { success: true as const, table: publicBlackjackView(table), chips: row.chips, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function refillGuestPlayChips(token: string) {
  const state = await requireSession(token);
  if (!state.success) return state;
  const granted = grantGuestChipRefill(state.row.chips);
  if (!granted.refilled) {
    return { success: false as const, message: `Refill is available when demo chips drop below ${GUEST_PLAY_MAX_WAGER}.`, ...publicSession(state.row, token) };
  }
  state.row.chips = granted.chips;
  await persistSession(state.row);
  return { success: true as const, refilled: true as const, ...publicSession(state.row, token) };
}

export async function resetGuestBlackjack(token: string) {
  const state = await requireSession(token);
  if (!state.success) return state;
  const row = state.row;
  let table = readTable(row);
  if (table.phase === "player") {
    try {
      while (table.phase === "player") table = standBlackjack(table);
    } catch {
      table = emptyTable();
    }
  } else if (table.phase === "dealer") {
    try {
      table = playDealer(table);
    } catch {
      table = emptyTable();
    }
  }
  if (table.phase === "settled") {
    await finishBlackjack(row, table, {
      serverSeed: row.serverSeed,
      serverSeedHash: row.serverSeedHash,
      clientSeed: row.clientSeed,
      nonce: row.seedNonce,
    });
  }
  row.blackjackJson = JSON.stringify(emptyTable());
  await persistSession(row);
  return {
    success: true as const,
    table: publicBlackjackView(emptyTable()),
    chips: row.chips,
    disclaimer: GUEST_PLAY_DISCLAIMER,
    cashValue: 0,
    sky444t: 0,
  };
}

export async function listGuestPlayTicker() {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(guestPlayTicker).orderBy(desc(guestPlayTicker.createdAt)).limit(36);
    return rows as TickerRow[];
  }, [] as TickerRow[]);
  const rows = dbRows.length > 0 ? dbRows : [...memory.ticker].slice(-36).reverse();
  return sanitizePublicTickerItems(rows, (row) => ({
    handle: row.handle,
    text: row.headline,
    dedupe: `${row.handle}|${row.headline}`,
  })).slice(0, 12).map((row) => ({ handle: row.handle, game: row.game, headline: row.headline, payout: row.payout, createdAt: row.createdAt }));
}

export async function listGuestPlayLeaderboard() {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(guestPlaySessions).orderBy(desc(guestPlaySessions.bestStreak)).limit(20);
    return rows as SessionRow[];
  }, [] as SessionRow[]);
  const source = dbRows.length > 0 ? dbRows : [...memory.sessions.values()];
  return source
    .slice()
    .sort((a, b) => b.bestStreak - a.bestStreak || b.wins - a.wins)
    .slice(0, 12)
    .map((row, index) => ({ rank: index + 1, handle: row.handle, bestStreak: row.bestStreak, wins: row.wins, plays: row.plays }));
}

export async function getGuestPlayJackpot() {
  const meter = await withDb(async (db) => {
    const [row] = await db.select().from(guestPlayJackpot).where(eq(guestPlayJackpot.id, "charity")).limit(1);
    return row?.meter ?? memory.jackpot;
  }, memory.jackpot);
  memory.jackpot = meter;
  return { meter, label: "Progressive charity demo pot", cashValue: 0, disclaimer: GUEST_PLAY_DISCLAIMER };
}

export async function listGuestPlayHistory(token: string) {
  const verified = verifyGuestToken(token);
  if (!verified) return [];
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(guestPlayRounds).where(eq(guestPlayRounds.nonce, verified.nonce)).orderBy(desc(guestPlayRounds.createdAt)).limit(20);
    return rows as RoundRow[];
  }, [] as RoundRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.rounds.filter((round) => round.nonce === verified.nonce).slice(-20).reverse();
  return rows.map((round) => ({
    id: round.id,
    game: round.game,
    wager: round.wager,
    payout: round.payout,
    won: round.won,
    outcome: round.outcome,
    nearMiss: round.nearMiss,
    serverSeedHash: round.serverSeedHash,
    serverSeed: round.serverSeed,
    clientSeed: round.clientSeed,
    seedNonce: round.seedNonce,
    createdAt: round.createdAt,
    cashValue: 0,
    sky444t: 0,
  }));
}

export async function verifyGuestPlayRound(input: { serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number }) {
  const hashMatches = hashArcadeSeed(input.serverSeed) === input.serverSeedHash;
  const digest = arcadeDigest(input.serverSeed, input.clientSeed, input.nonce);
  return {
    hashMatches,
    digest,
    roll: digestToRoll(digest),
    disclaimer: GUEST_PLAY_DISCLAIMER,
  };
}

export async function migrateGuestPlayProgress(userId: number, token?: string) {
  if (!token) return { success: false as const, message: "No guest play session to migrate." };
  const verified = verifyGuestToken(token);
  if (!verified) return { success: false as const, message: "Guest session expired." };
  const existing = memory.claims.get(userId) ?? await withDb(async (db) => {
    const [row] = await db.select().from(guestPlayProgressClaims).where(eq(guestPlayProgressClaims.userId, userId)).limit(1);
    return row ?? null;
  }, null);
  if (existing) return { success: true as const, alreadyClaimed: true as const, creditedSky444t: 0 };
  const row = await loadSession(verified.nonce);
  if (!row) return { success: false as const, message: "Guest session expired." };
  const before = await getUserSky444tBalance(userId);
  const migrated = await migrateGuestArcadeProgress(userId, { streak: row.bestStreak, bestStreak: row.bestStreak, winStreak: row.streak });
  const after = await getUserSky444tBalance(userId);
  const claim: ClaimRow = {
    userId,
    nonce: row.nonce,
    streak: row.bestStreak,
    bestStreak: row.bestStreak,
    achievementsJson: row.achievementsJson,
    claimedAt: new Date(),
  };
  memory.claims.set(userId, claim);
  row.claimedByUserId = userId;
  await persistSession(row);
  await withDb(async (db) => {
    await db.insert(guestPlayProgressClaims).values(claim);
    return true;
  }, false);
  return {
    success: true as const,
    alreadyClaimed: false as const,
    creditedSky444t: 0,
    sky444tUnchanged: before === after,
    migrated,
    disclaimer: GUEST_PLAY_DISCLAIMER,
  };
}

export async function readGuestCrashPointForTests(token: string) {
  const verified = verifyGuestToken(token);
  if (!verified) return null;
  const row = await loadSession(verified.nonce);
  return row ? readLiveCrash(row)?.crashPoint ?? null : null;
}

export async function listGuestPlaySessionRows() {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(guestPlaySessions).orderBy(desc(guestPlaySessions.bestStreak)).limit(80);
    return rows as SessionRow[];
  }, [] as SessionRow[]);
  const merged = new Map<string, SessionRow>();
  for (const row of dbRows) merged.set(row.nonce, row);
  for (const row of memory.sessions.values()) merged.set(row.nonce, row);
  return [...merged.values()];
}

export function listGuestPlayRoundRows() {
  return [...memory.rounds];
}

export function resetGuestPlayMemoryForTests() {
  memory.sessions.clear();
  memory.rounds.length = 0;
  memory.ticker.length = 0;
  memory.jackpot = GUEST_PLAY_JACKPOT_SEED;
  memory.claims.clear();
}
