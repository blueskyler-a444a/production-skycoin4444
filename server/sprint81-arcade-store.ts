import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import {
  arcadeCoinflipChallenges,
  arcadeFairSeeds,
  arcadeRounds,
  arcadeTriviaRuns,
} from "../drizzle/schema-extended";
import {
  ARCADE_MAX_WAGER,
  ARCADE_MIN_WAGER,
  crashMultiplierAt,
  crashPayout,
  crashPointFromDigest,
  coinflipFromDigest,
  isPlinkoRisk,
  plinkoPathFromDigest,
  plinkoPayout,
  splitArcadePool,
  splitCoinflipPot,
  triviaPayout,
  triviaScore,
  type PlinkoRisk,
} from "@shared/sprint81-fair";
import { pickTriviaSprint, publicTriviaQuestion, triviaQuestionPool } from "@shared/sprint81-trivia";
import { SKY444T_TOKEN, isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { isTokenWagersEnabled } from "@shared/token-features";
import { utcDayStamp } from "@shared/gaming-fairness";
import { creditSandboxAmount, debitSky444t, getUserSky444tBalance, recordArcadeCharityImpact } from "./ecosystem-pillars-store";
import { arcadeDigest, createArcadeSeed, hashArcadeSeed } from "./sprint81-crypto";
import { sendInboxMessage } from "./private-inbox-store";
import { sendGroupMessage } from "./sprint81-messaging-store";

type SeedRow = { userId: number; serverSeed: string; serverSeedHash: string; clientSeed: string; nonce: number };
type RoundRow = {
  id: string;
  userId: number;
  game: string;
  wager: number;
  charityAmount: number;
  platformAmount: number;
  payout: number;
  status: string;
  clientSeed: string;
  serverSeed: string;
  serverSeedHash: string;
  nonce: number;
  outcomeJson: string;
  createdAt: Date;
  settledAt: Date | null;
};
type FlipRow = {
  id: string;
  creatorId: number;
  opponentId: number | null;
  stake: number;
  status: string;
  winnerId: number | null;
  inviteThreadId: number | null;
  inviteRoomId: number | null;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  resultSide: string | null;
  createdAt: Date;
  settledAt: Date | null;
};
type TriviaRow = {
  id: string;
  userId: number;
  dayStamp: string;
  score: number;
  correct: number;
  streak: number;
  payout: number;
  charityXp: number;
  questionsJson: string;
  answersJson: string | null;
  status: string;
  startedAt: Date;
  settledAt: Date | null;
};

const memory = {
  seeds: new Map<number, SeedRow>(),
  rounds: [] as RoundRow[],
  flips: [] as FlipRow[],
  trivia: [] as TriviaRow[],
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

function failClosed() {
  if (!isTokenWagersEnabled()) {
    return { success: false as const, message: "Charity arcade wagers stay fail-closed while ENABLE_TOKEN_WAGERS is false. SKY444T is a $0-value testnet token and real-money wagering is disabled." };
  }
  return null;
}

async function requireWagerReady(userId: number) {
  const closed = failClosed();
  if (closed) return closed;
  const { assertWagerAllowed } = await import("./token-ledger");
  const gate = await assertWagerAllowed(userId);
  if (!gate.success) return gate;
  return null;
}

function validWager(wager: number) {
  return Number.isInteger(wager) && wager >= ARCADE_MIN_WAGER && wager <= ARCADE_MAX_WAGER;
}

async function nextSeed(userId: number, clientSeed?: string) {
  const existing = memory.seeds.get(userId) ?? await withDb(async (db) => {
    const [row] = await db.select().from(arcadeFairSeeds).where(eq(arcadeFairSeeds.userId, userId)).limit(1);
    return row ?? null;
  }, null as SeedRow | null);
  const seed: SeedRow = existing ?? {
    userId,
    serverSeed: createArcadeSeed(),
    serverSeedHash: "",
    clientSeed: (clientSeed || "sky-arcade").slice(0, 64),
    nonce: 0,
  };
  if (!seed.serverSeedHash) seed.serverSeedHash = hashArcadeSeed(seed.serverSeed);
  if (clientSeed) seed.clientSeed = clientSeed.slice(0, 64);
  seed.nonce += 1;
  memory.seeds.set(userId, seed);
  await withDb(async (db) => {
    await db.insert(arcadeFairSeeds).values(seed).onDuplicateKeyUpdate({
      set: { serverSeed: seed.serverSeed, serverSeedHash: seed.serverSeedHash, clientSeed: seed.clientSeed, nonce: seed.nonce },
    });
    return true;
  }, true);
  return seed;
}

async function rotateSeed(userId: number) {
  const next: SeedRow = {
    userId,
    serverSeed: createArcadeSeed(),
    serverSeedHash: "",
    clientSeed: memory.seeds.get(userId)?.clientSeed ?? "sky-arcade",
    nonce: 0,
  };
  next.serverSeedHash = hashArcadeSeed(next.serverSeed);
  memory.seeds.set(userId, next);
  await withDb(async (db) => {
    await db.insert(arcadeFairSeeds).values(next).onDuplicateKeyUpdate({
      set: { serverSeed: next.serverSeed, serverSeedHash: next.serverSeedHash, clientSeed: next.clientSeed, nonce: 0 },
    });
    return true;
  }, true);
  return next;
}

export async function getArcadeFairState(userId: number) {
  const seed = memory.seeds.get(userId) ?? await nextSeed(userId);
  return {
    serverSeedHash: seed.serverSeedHash,
    clientSeed: seed.clientSeed,
    nonce: seed.nonce,
    disclaimer: SKY444T_TOKEN.disclaimer,
    financialSandboxEnabled: isTokenWagersEnabled(),
    balance: await getUserSky444tBalance(userId),
  };
}

async function persistRound(row: RoundRow) {
  memory.rounds.push(row);
  await withDb(async (db) => {
    await db.insert(arcadeRounds).values(row);
    return true;
  }, true);
}

async function updateRound(row: RoundRow) {
  await withDb(async (db) => {
    await db.update(arcadeRounds).set({
      payout: row.payout,
      status: row.status,
      outcomeJson: row.outcomeJson,
      settledAt: row.settledAt,
    }).where(eq(arcadeRounds.id, row.id));
    return true;
  }, true);
}

export async function startCrashRound(input: { userId: number; wager: number; autoCashout?: number; clientSeed?: string }) {
  const closed = await requireWagerReady(input.userId);
  if (closed) return closed;
  if (!validWager(input.wager)) return { success: false as const, message: "Wager must be a whole SKY444T amount between 1 and 500." };
  const live = memory.rounds.find((row) => row.userId === input.userId && row.game === "crash" && row.status === "live");
  if (live) return { success: false as const, message: "Finish the live SkyCrash round before starting another." };
  const debit = await debitSky444t(input.userId, input.wager, "arcadeCrash", "skycrash");
  if (!debit.success) return debit;
  const split = splitArcadePool(input.wager);
  await recordArcadeCharityImpact(input.userId, split.charity, "skycrash");
  const seed = await nextSeed(input.userId, input.clientSeed);
  const digest = arcadeDigest(seed.serverSeed, seed.clientSeed, seed.nonce);
  const crashPoint = crashPointFromDigest(digest);
  const autoCashout = input.autoCashout && input.autoCashout >= 1.01 ? Math.min(100, input.autoCashout) : null;
  const row: RoundRow = {
    id: nanoid(16),
    userId: input.userId,
    game: "crash",
    wager: input.wager,
    charityAmount: split.charity,
    platformAmount: 0,
    payout: 0,
    status: "live",
    clientSeed: seed.clientSeed,
    serverSeed: seed.serverSeed,
    serverSeedHash: seed.serverSeedHash,
    nonce: seed.nonce,
    outcomeJson: JSON.stringify({ crashPoint, autoCashout, startedAt: Date.now(), playable: split.remainder, digest }),
    createdAt: new Date(),
    settledAt: null,
  };
  await persistRound(row);
  return {
    success: true as const,
    roundId: row.id,
    serverSeedHash: row.serverSeedHash,
    startedAt: Date.now(),
    charity: split.charity,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

async function findRound(roundId: string) {
  return memory.rounds.find((row) => row.id === roundId) ?? await withDb(async (db) => {
    const [row] = await db.select().from(arcadeRounds).where(eq(arcadeRounds.id, roundId)).limit(1);
    return row ?? null;
  }, null as RoundRow | null);
}

async function bustCrash(row: RoundRow) {
  const outcome = JSON.parse(row.outcomeJson) as { crashPoint: number };
  row.status = "crashed";
  row.payout = 0;
  row.settledAt = new Date();
  await updateRound(row);
  const revealed = row.serverSeed;
  await rotateSeed(row.userId);
  return {
    success: true as const,
    crashed: true,
    crashPoint: outcome.crashPoint,
    payout: 0,
    charity: row.charityAmount,
    serverSeed: revealed,
    serverSeedHash: row.serverSeedHash,
    clientSeed: row.clientSeed,
    nonce: row.nonce,
  };
}

async function settleCrash(userId: number, roundId: string, cashoutAt: number, auto = false) {
  const row = await findRound(roundId);
  if (!row || row.userId !== userId || row.game !== "crash") return { success: false as const, message: "Crash round not found." };
  if (row.status !== "live") return { success: false as const, message: "That SkyCrash round already settled." };
  const outcome = JSON.parse(row.outcomeJson) as { crashPoint: number; startedAt: number; playable: number };
  const elapsed = Date.now() - outcome.startedAt;
  const liveMultiplier = auto ? cashoutAt : crashMultiplierAt(elapsed);
  if (liveMultiplier >= outcome.crashPoint) return bustCrash(row);
  const payout = crashPayout(outcome.playable, liveMultiplier);
  if (payout > 0) await creditSandboxAmount(userId, payout, "arcadeCrashPayout", row.id);
  row.status = "cashed";
  row.payout = payout;
  row.settledAt = new Date();
  row.outcomeJson = JSON.stringify({ ...outcome, cashoutAt: liveMultiplier });
  await updateRound(row);
  const revealed = row.serverSeed;
  await rotateSeed(userId);
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteGameWin(userId, "skycrash", payout > 0, row.nonce);
  } catch {
    // Impact Points stay best-effort after arcade cash-outs.
  }
  return {
    success: true as const,
    crashed: false,
    cashoutAt: liveMultiplier,
    crashPoint: outcome.crashPoint,
    payout,
    charity: row.charityAmount,
    serverSeed: revealed,
    serverSeedHash: row.serverSeedHash,
    clientSeed: row.clientSeed,
    nonce: row.nonce,
  };
}

export async function cashOutCrash(userId: number, roundId: string) {
  return settleCrash(userId, roundId, 0, false);
}

export async function crashRoundState(userId: number, roundId: string) {
  const row = await findRound(roundId);
  if (!row || row.userId !== userId) return { success: false as const, message: "Crash round not found." };
  const outcome = JSON.parse(row.outcomeJson) as { crashPoint: number; startedAt: number };
  if (row.status === "live") {
    const elapsed = Date.now() - outcome.startedAt;
    const multiplier = crashMultiplierAt(elapsed);
    if (multiplier >= outcome.crashPoint) return bustCrash(row);
    const autoCashout = (outcome as { autoCashout?: number | null }).autoCashout;
    if (autoCashout && multiplier >= autoCashout && autoCashout < outcome.crashPoint) {
      return settleCrash(userId, roundId, autoCashout, true);
    }
    return { success: true as const, status: "live" as const, multiplier, elapsedMs: elapsed, serverSeedHash: row.serverSeedHash };
  }
  return {
    success: true as const,
    status: row.status,
    payout: row.payout,
    crashPoint: outcome.crashPoint,
    serverSeed: row.serverSeed,
    serverSeedHash: row.serverSeedHash,
  };
}

export async function playPlinko(input: { userId: number; wager: number; risk: string; rows?: number; clientSeed?: string }) {
  const closed = await requireWagerReady(input.userId);
  if (closed) return closed;
  if (!validWager(input.wager)) return { success: false as const, message: "Wager must be a whole SKY444T amount between 1 and 500." };
  if (!isPlinkoRisk(input.risk)) return { success: false as const, message: "Choose Low, Medium, or High risk." };
  const debit = await debitSky444t(input.userId, input.wager, "arcadePlinko", input.risk);
  if (!debit.success) return debit;
  const split = splitArcadePool(input.wager);
  await recordArcadeCharityImpact(input.userId, split.charity, "plinko");
  const seed = await nextSeed(input.userId, input.clientSeed);
  const digest = arcadeDigest(seed.serverSeed, seed.clientSeed, seed.nonce);
  const path = plinkoPathFromDigest(digest, input.risk as PlinkoRisk, input.rows);
  const payout = plinkoPayout(split.remainder, path.multiplier);
  if (payout > 0) await creditSandboxAmount(input.userId, payout, "arcadePlinkoPayout", input.risk);
  const revealed = seed.serverSeed;
  const hash = seed.serverSeedHash;
  const nonce = seed.nonce;
  const clientSeed = seed.clientSeed;
  await persistRound({
    id: nanoid(16),
    userId: input.userId,
    game: "plinko",
    wager: input.wager,
    charityAmount: split.charity,
    platformAmount: 0,
    payout,
    status: "settled",
    clientSeed,
    serverSeed: revealed,
    serverSeedHash: hash,
    nonce,
    outcomeJson: JSON.stringify(path),
    createdAt: new Date(),
    settledAt: new Date(),
  });
  await rotateSeed(input.userId);
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteGameWin(input.userId, "plinko", payout > input.wager, nonce);
  } catch {
    // Impact Points stay best-effort after arcade rounds.
  }
  return {
    success: true as const,
    ...path,
    payout,
    charity: split.charity,
    serverSeed: revealed,
    serverSeedHash: hash,
    clientSeed,
    nonce,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

async function persistFlip(row: FlipRow) {
  memory.flips.push(row);
  await withDb(async (db) => {
    await db.insert(arcadeCoinflipChallenges).values(row);
    return true;
  }, true);
}

export async function createCoinflipChallenge(input: {
  userId: number;
  stake: number;
  opponentId?: number;
  threadId?: number;
  roomId?: number;
  clientSeed?: string;
}) {
  const closed = await requireWagerReady(input.userId);
  if (closed) return closed;
  if (!validWager(input.stake)) return { success: false as const, message: "Stake must be a whole SKY444T amount between 1 and 500." };
  if (input.opponentId && input.opponentId === input.userId) return { success: false as const, message: "You cannot challenge yourself." };
  const debit = await debitSky444t(input.userId, input.stake, "arcadeCoinflipLock", "create");
  if (!debit.success) return debit;
  const serverSeed = createArcadeSeed();
  const row: FlipRow = {
    id: nanoid(16),
    creatorId: input.userId,
    opponentId: input.opponentId ?? null,
    stake: input.stake,
    status: "open",
    winnerId: null,
    inviteThreadId: input.threadId ?? null,
    inviteRoomId: input.roomId ?? null,
    serverSeed,
    serverSeedHash: hashArcadeSeed(serverSeed),
    clientSeed: (input.clientSeed || "sky-coinflip").slice(0, 64),
    nonce: 1,
    resultSide: null,
    createdAt: new Date(),
    settledAt: null,
  };
  await persistFlip(row);
  const inviteText = `4444 Coinflip challenge · ${input.stake} SKY444T · id ${row.id}`;
  if (input.threadId) {
    await sendInboxMessage({ senderId: input.userId, threadId: input.threadId, content: inviteText, kind: "game_invite" });
  }
  if (input.roomId) {
    await sendGroupMessage({ userId: input.userId, roomId: input.roomId, content: inviteText, kind: "game_invite" });
  }
  return { success: true as const, challenge: { id: row.id, stake: row.stake, serverSeedHash: row.serverSeedHash, status: row.status } };
}

export async function listOpenCoinflips() {
  const dbRows = await withDb(async (db) => db.select().from(arcadeCoinflipChallenges).where(eq(arcadeCoinflipChallenges.status, "open")).orderBy(desc(arcadeCoinflipChallenges.createdAt)), [] as FlipRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.flips.filter((row) => row.status === "open");
  return rows.map((row) => ({ id: row.id, creatorId: row.creatorId, opponentId: row.opponentId, stake: row.stake, serverSeedHash: row.serverSeedHash, createdAt: row.createdAt }));
}

async function findFlip(id: string) {
  return memory.flips.find((row) => row.id === id) ?? await withDb(async (db) => {
    const [row] = await db.select().from(arcadeCoinflipChallenges).where(eq(arcadeCoinflipChallenges.id, id)).limit(1);
    return row ?? null;
  }, null as FlipRow | null);
}

export async function acceptCoinflipChallenge(userId: number, challengeId: string) {
  const closed = await requireWagerReady(userId);
  if (closed) return closed;
  const row = await findFlip(challengeId);
  if (!row || row.status !== "open") return { success: false as const, message: "That coinflip is no longer open." };
  if (row.creatorId === userId) return { success: false as const, message: "You cannot accept your own challenge." };
  if (row.opponentId && row.opponentId !== userId) return { success: false as const, message: "This challenge is reserved for another player." };
  const debit = await debitSky444t(userId, row.stake, "arcadeCoinflipLock", challengeId);
  if (!debit.success) return debit;
  const digest = arcadeDigest(row.serverSeed, row.clientSeed, row.nonce);
  const side = coinflipFromDigest(digest);
  const winnerId = side === "heads" ? row.creatorId : userId;
  const split = splitCoinflipPot(row.stake * 2);
  await creditSandboxAmount(winnerId, split.winner, "arcadeCoinflipWin", challengeId);
  await recordArcadeCharityImpact(winnerId, split.charity, "coinflip");
  row.opponentId = userId;
  row.status = "settled";
  row.winnerId = winnerId;
  row.resultSide = side;
  row.settledAt = new Date();
  const mem = memory.flips.find((item) => item.id === challengeId);
  if (mem) Object.assign(mem, row);
  await withDb(async (db) => {
    await db.update(arcadeCoinflipChallenges).set({
      opponentId: userId,
      status: "settled",
      winnerId,
      resultSide: side,
      settledAt: new Date(),
    }).where(eq(arcadeCoinflipChallenges.id, challengeId));
    return true;
  }, true);
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteGameWin(winnerId, "coinflip", true, row.nonce);
  } catch {
    // Impact Points stay best-effort after arcade rounds.
  }
  return {
    success: true as const,
    side,
    winnerId,
    split,
    serverSeed: row.serverSeed,
    serverSeedHash: row.serverSeedHash,
    clientSeed: row.clientSeed,
    nonce: row.nonce,
    youWon: winnerId === userId,
  };
}

export async function startTriviaBlitz(userId: number) {
  const dayStamp = utcDayStamp();
  const serverSeed = createArcadeSeed();
  const digest = arcadeDigest(serverSeed, "trivia", 1);
  const questions = pickTriviaSprint(Number.parseInt(digest.slice(0, 8), 16), 5);
  const row: TriviaRow = {
    id: nanoid(16),
    userId,
    dayStamp,
    score: 0,
    correct: 0,
    streak: 0,
    payout: 0,
    charityXp: 0,
    questionsJson: JSON.stringify({ serverSeed, hash: hashArcadeSeed(serverSeed), ids: questions.map((q) => q.id) }),
    answersJson: null,
    status: "live",
    startedAt: new Date(),
    settledAt: null,
  };
  memory.trivia.push(row);
  await withDb(async (db) => {
    await db.insert(arcadeTriviaRuns).values(row);
    return true;
  }, true);
  return {
    success: true as const,
    runId: row.id,
    seconds: 60,
    questions: questions.map(publicTriviaQuestion),
    serverSeedHash: hashArcadeSeed(serverSeed),
  };
}

export async function submitTriviaBlitz(input: { userId: number; runId: string; answers: number[] }) {
  const row = memory.trivia.find((item) => item.id === input.runId) ?? await withDb(async (db) => {
    const [found] = await db.select().from(arcadeTriviaRuns).where(eq(arcadeTriviaRuns.id, input.runId)).limit(1);
    return found ?? null;
  }, null as TriviaRow | null);
  if (!row || row.userId !== input.userId) return { success: false as const, message: "Trivia run not found." };
  if (row.status !== "live") return { success: false as const, message: "That trivia sprint already settled.", alreadySettled: true, score: row.score, payout: row.payout };
  const elapsed = Date.now() - row.startedAt.getTime();
  if (elapsed > 75_000) {
    row.status = "expired";
    row.settledAt = new Date();
    return { success: false as const, message: "Trivia Blitz timed out." };
  }
  const meta = JSON.parse(row.questionsJson) as { ids: string[]; serverSeed: string; hash: string };
  const pool = triviaQuestionPool();
  const questions = meta.ids.map((id) => pool.find((item) => item.id === id)!).filter(Boolean);
  if (input.answers.length !== questions.length) return { success: false as const, message: "Answer every trivia question." };
  let correct = 0;
  let streak = 0;
  let bestStreak = 0;
  questions.forEach((question, index) => {
    if (input.answers[index] === question.correctIndex) {
      correct += 1;
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
    }
  });
  const remainingMs = Math.max(0, 60_000 - elapsed);
  const score = triviaScore({ correct, streak: bestStreak, remainingMs });
  const payout = triviaPayout(score);
  if (payout.sky444t > 0) await creditSandboxAmount(input.userId, payout.sky444t, "arcadeTriviaPayout", row.id);
  await recordArcadeCharityImpact(input.userId, payout.charityXp, "trivia");
  row.score = score;
  row.correct = correct;
  row.streak = bestStreak;
  row.payout = payout.sky444t;
  row.charityXp = payout.charityXp;
  row.answersJson = JSON.stringify(input.answers);
  row.status = "settled";
  row.settledAt = new Date();
  await withDb(async (db) => {
    await db.update(arcadeTriviaRuns).set({
      score,
      correct,
      streak: bestStreak,
      payout: payout.sky444t,
      charityXp: payout.charityXp,
      answersJson: row.answersJson,
      status: "settled",
      settledAt: new Date(),
    }).where(eq(arcadeTriviaRuns.id, row.id));
    return true;
  }, true);
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteGameWin(input.userId, "trivia", score > 0, row.id);
  } catch {
    // Impact Points stay best-effort after arcade rounds.
  }
  return {
    success: true as const,
    score,
    correct,
    streak: bestStreak,
    payout: payout.sky444t,
    charityXp: payout.charityXp,
    serverSeed: meta.serverSeed,
    serverSeedHash: meta.hash,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function triviaLeaderboard(dayStamp = utcDayStamp()) {
  const dbRows = await withDb(async (db) => db.select().from(arcadeTriviaRuns).where(eq(arcadeTriviaRuns.dayStamp, dayStamp)).orderBy(desc(arcadeTriviaRuns.score)), [] as TriviaRow[]);
  const rows = (dbRows.length > 0 ? dbRows : memory.trivia.filter((row) => row.dayStamp === dayStamp && row.status === "settled"))
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);
  return rows.map((row, index) => ({ rank: index + 1, userId: row.userId, score: row.score, payout: row.payout }));
}

export async function arcadeHistory(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(arcadeRounds).where(eq(arcadeRounds.userId, userId)).orderBy(desc(arcadeRounds.createdAt)), [] as RoundRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.rounds.filter((row) => row.userId === userId);
  return rows.slice(0, 20).map((row) => ({
    id: row.id,
    game: row.game,
    wager: row.wager,
    payout: row.payout,
    charity: row.charityAmount,
    status: row.status,
  }));
}

export function resetArcadeMemoryForTests() {
  memory.seeds.clear();
  memory.rounds = [];
  memory.flips = [];
  memory.trivia = [];
}
