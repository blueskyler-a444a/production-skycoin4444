import { and, desc, eq, or } from "drizzle-orm";
import { getDb } from "./db";
import {
  economyRevenueLedger,
  speedDatingDecisions,
  speedDatingMessages,
  speedDatingQueue,
  speedDatingRounds,
} from "../drizzle/schema-extended";
import {
  ICEBREAKER_TIP_AMOUNT_SKY444T,
  SPEED_DATING_DISCLOSURE,
  SPEED_DATING_EXTEND_MS,
  SPEED_DATING_MAX_EXTENDS,
  SPEED_DATING_ROUND_MS,
  SPRINT80_DISCLAIMER,
  pickIcebreaker,
  remainingMs,
  splitIcebreakerTip,
} from "@shared/sprint80";
import { getDatingProfile } from "./dating-hub-store";
import { creditSky444t, debitSky444t } from "./ecosystem-pillars-store";
import { ensureSocialSandboxCredits } from "./universal-tips-store";
import { ensureThread, sendInboxMessage } from "./private-inbox-store";
import { incrementTipGoal } from "./tip-goal-store";

type QueueRow = { userId: number; status: string; joinedAt: Date };
type RoundRow = {
  id: number;
  userLowId: number;
  userHighId: number;
  icebreaker: string;
  status: string;
  extendCount: number;
  threadId: number | null;
  startedAt: Date;
  endsAt: Date;
  endedAt: Date | null;
};
type MessageRow = { id: number; roundId: number; senderId: number; content: string; createdAt: Date };
type DecisionRow = { id: number; roundId: number; userId: number; decision: string; createdAt: Date };

const memory = {
  nextRound: 1,
  nextMessage: 1,
  nextDecision: 1,
  queue: new Map<number, QueueRow>(),
  rounds: [] as RoundRow[],
  messages: [] as MessageRow[],
  decisions: [] as DecisionRow[],
};

function readInsertId(result: unknown) {
  if (!result) return 0;
  if (Array.isArray(result)) return Number((result[0] as { insertId?: number } | undefined)?.insertId ?? 0);
  return Number((result as { insertId?: number }).insertId ?? 0);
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

function pairIds(a: number, b: number) {
  return a < b ? { low: a, high: b } : { low: b, high: a };
}

function peerId(round: RoundRow, userId: number) {
  return round.userLowId === userId ? round.userHighId : round.userLowId;
}

export async function resetSpeedDatingMemoryForTests() {
  memory.nextRound = 1;
  memory.nextMessage = 1;
  memory.nextDecision = 1;
  memory.queue.clear();
  memory.rounds = [];
  memory.messages = [];
  memory.decisions = [];
  await withDb(async (db) => {
    await db.delete(speedDatingDecisions);
    await db.delete(speedDatingMessages);
    await db.delete(speedDatingRounds);
    await db.delete(speedDatingQueue);
    return true;
  }, true);
}

async function requireAdultDating(userId: number) {
  const profile = await getDatingProfile(userId);
  if (!profile?.optedIn || !profile.ageConfirmed) {
    return { ok: false as const, message: "Speed-Dating Roulette is 18+ and requires an opted-in dating profile." };
  }
  return { ok: true as const, profile };
}

async function loadQueue(): Promise<QueueRow[]> {
  const dbRows = await withDb(async (db) => db.select().from(speedDatingQueue), [] as QueueRow[]);
  return dbRows.length > 0 ? dbRows : [...memory.queue.values()];
}

async function loadRounds(): Promise<RoundRow[]> {
  const dbRows = await withDb(async (db) => db.select().from(speedDatingRounds).orderBy(desc(speedDatingRounds.id)), [] as RoundRow[]);
  return dbRows.length > 0 ? dbRows : memory.rounds;
}

async function persistQueue(row: QueueRow) {
  memory.queue.set(row.userId, row);
  await withDb(async (db) => {
    await db.insert(speedDatingQueue).values(row).onDuplicateKeyUpdate({ set: { status: row.status, joinedAt: row.joinedAt } });
    return true;
  }, true);
}

async function persistRound(row: RoundRow) {
  const existing = memory.rounds.find((item) => item.id === row.id);
  if (existing) Object.assign(existing, row);
  else memory.rounds.unshift(row);
  await withDb(async (db) => {
    await db.update(speedDatingRounds).set({
      status: row.status,
      extendCount: row.extendCount,
      threadId: row.threadId,
      endsAt: row.endsAt,
      endedAt: row.endedAt,
    }).where(eq(speedDatingRounds.id, row.id));
    return true;
  }, true);
}

async function expireIfNeeded(round: RoundRow) {
  if (round.status !== "active") return round;
  if (remainingMs(round.endsAt) > 0) return round;
  round.status = "ended";
  round.endedAt = new Date();
  await persistRound(round);
  return round;
}

async function findActiveRound(userId: number) {
  const rounds = await loadRounds();
  const found = rounds.find((round) => round.status === "active" && (round.userLowId === userId || round.userHighId === userId));
  if (!found) return null;
  return expireIfNeeded(found);
}

async function tryPair(userId: number) {
  const queue = (await loadQueue()).filter((row) => row.status === "waiting" && row.userId !== userId);
  const partner = queue.sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime())[0];
  if (!partner) return null;
  const { low, high } = pairIds(userId, partner.userId);
  const startedAt = new Date();
  const round: RoundRow = {
    id: memory.nextRound++,
    userLowId: low,
    userHighId: high,
    icebreaker: pickIcebreaker(low + high + startedAt.getTime()),
    status: "active",
    extendCount: 0,
    threadId: null,
    startedAt,
    endsAt: new Date(startedAt.getTime() + SPEED_DATING_ROUND_MS),
    endedAt: null,
  };
  memory.rounds.unshift(round);
  const insertedId = await withDb(async (db) => {
    const result = await db.insert(speedDatingRounds).values({
      userLowId: round.userLowId,
      userHighId: round.userHighId,
      icebreaker: round.icebreaker,
      status: "active",
      extendCount: 0,
      startedAt: round.startedAt,
      endsAt: round.endsAt,
    });
    return readInsertId(result);
  }, round.id);
  round.id = insertedId || round.id;
  await persistQueue({ userId, status: "matched", joinedAt: new Date() });
  await persistQueue({ userId: partner.userId, status: "matched", joinedAt: partner.joinedAt });
  return round;
}

async function serializeRound(round: RoundRow, userId: number) {
  const live = await expireIfNeeded(round);
  const messages = await listRoundMessages(live.id, userId);
  const decisions = await listDecisions(live.id);
  const mine = decisions.find((item) => item.userId === userId)?.decision ?? null;
  const theirs = decisions.find((item) => item.userId === peerId(live, userId))?.decision ?? null;
  return {
    id: live.id,
    peerId: peerId(live, userId),
    icebreaker: live.icebreaker,
    status: live.status,
    extendCount: live.extendCount,
    threadId: live.threadId,
    startedAt: live.startedAt,
    endsAt: live.endsAt,
    remainingMs: remainingMs(live.endsAt),
    myDecision: mine,
    peerDecision: theirs,
    matched: live.status === "matched",
    messages: messages.success ? messages.messages : [],
    disclosure: SPEED_DATING_DISCLOSURE,
  };
}

export async function joinSpeedDatingQueue(userId: number) {
  const gate = await requireAdultDating(userId);
  if (!gate.ok) return { success: false as const, message: gate.message };
  const active = await findActiveRound(userId);
  if (active) return { success: true as const, queued: false as const, round: await serializeRound(active, userId) };
  await persistQueue({ userId, status: "waiting", joinedAt: new Date() });
  const paired = await tryPair(userId);
  if (paired) return { success: true as const, queued: false as const, round: await serializeRound(paired, userId) };
  const waiting = (await loadQueue()).filter((row) => row.status === "waiting").length;
  return { success: true as const, queued: true as const, waiting, disclosure: SPEED_DATING_DISCLOSURE };
}

export async function leaveSpeedDatingQueue(userId: number) {
  memory.queue.delete(userId);
  await withDb(async (db) => {
    await db.delete(speedDatingQueue).where(eq(speedDatingQueue.userId, userId));
    return true;
  }, true);
  return { success: true as const };
}

export async function getSpeedDatingState(userId: number) {
  const gate = await requireAdultDating(userId);
  if (!gate.ok) return { success: false as const, gated: true as const, message: gate.message, disclosure: SPEED_DATING_DISCLOSURE };
  const active = await findActiveRound(userId);
  if (active) return { success: true as const, gated: false as const, queued: false as const, round: await serializeRound(active, userId) };
  const queue = await loadQueue();
  const mine = queue.find((row) => row.userId === userId && row.status === "waiting");
  return {
    success: true as const,
    gated: false as const,
    queued: Boolean(mine),
    waiting: queue.filter((row) => row.status === "waiting").length,
    round: null,
    disclosure: SPEED_DATING_DISCLOSURE,
  };
}

async function listDecisions(roundId: number) {
  const dbRows = await withDb(async (db) => db.select().from(speedDatingDecisions).where(eq(speedDatingDecisions.roundId, roundId)), [] as DecisionRow[]);
  return dbRows.length > 0 ? dbRows : memory.decisions.filter((item) => item.roundId === roundId);
}

export async function listRoundMessages(roundId: number, userId: number) {
  const rounds = await loadRounds();
  const round = rounds.find((item) => item.id === roundId) ?? memory.rounds.find((item) => item.id === roundId);
  if (!round || (round.userLowId !== userId && round.userHighId !== userId)) {
    return { success: false as const, message: "That speed-dating round is not yours.", messages: [] as MessageRow[] };
  }
  const dbRows = await withDb(async (db) => {
    return db.select().from(speedDatingMessages).where(eq(speedDatingMessages.roundId, roundId)).orderBy(speedDatingMessages.createdAt);
  }, [] as MessageRow[]);
  const messages = dbRows.length > 0 ? dbRows : memory.messages.filter((item) => item.roundId === roundId);
  return { success: true as const, messages };
}

export async function sendSpeedDatingChat(userId: number, roundId: number, content: string) {
  const rounds = await loadRounds();
  const round = rounds.find((item) => item.id === roundId) ?? memory.rounds.find((item) => item.id === roundId);
  if (!round || (round.userLowId !== userId && round.userHighId !== userId)) {
    return { success: false as const, message: "That speed-dating round is not yours." };
  }
  const live = await expireIfNeeded(round);
  if (live.status !== "active") return { success: false as const, message: "This 3-minute round has ended." };
  const text = content.trim().slice(0, 500);
  if (!text) return { success: false as const, message: "Chat cannot be empty." };
  const row: MessageRow = { id: memory.nextMessage++, roundId, senderId: userId, content: text, createdAt: new Date() };
  memory.messages.push(row);
  const insertedId = await withDb(async (db) => {
    const result = await db.insert(speedDatingMessages).values({ roundId, senderId: userId, content: text });
    return readInsertId(result);
  }, row.id);
  row.id = insertedId || row.id;
  return { success: true as const, message: row };
}

async function recordDecision(roundId: number, userId: number, decision: string) {
  const existing = memory.decisions.find((item) => item.roundId === roundId && item.userId === userId);
  if (existing) existing.decision = decision;
  else memory.decisions.push({ id: memory.nextDecision++, roundId, userId, decision, createdAt: new Date() });
  await withDb(async (db) => {
    await db.insert(speedDatingDecisions).values({ roundId, userId, decision }).onDuplicateKeyUpdate({ set: { decision } });
    return true;
  }, true);
}

async function unlockMatch(round: RoundRow) {
  const thread = await ensureThread(round.userLowId, round.userHighId);
  const threadId = thread.success ? thread.thread.id : null;
  round.status = "matched";
  round.threadId = threadId;
  round.endedAt = new Date();
  await persistRound(round);
  if (thread.success) {
    await sendInboxMessage({
      senderId: round.userLowId,
      threadId: thread.thread.id,
      content: "Speed-Dating Roulette mutual match. Private chat is unlocked. Use PGP ciphertext in Messages for an encrypted thread.",
      kind: "match",
    });
  }
  return threadId;
}

export async function decideSpeedDating(userId: number, roundId: number, decision: "match" | "extend" | "next") {
  const rounds = await loadRounds();
  const round = rounds.find((item) => item.id === roundId) ?? memory.rounds.find((item) => item.id === roundId);
  if (!round || (round.userLowId !== userId && round.userHighId !== userId)) {
    return { success: false as const, message: "That speed-dating round is not yours." };
  }
  const live = await expireIfNeeded({ ...round });
  Object.assign(round, live);
  if (round.status !== "active") return { success: false as const, message: "This 3-minute round has ended.", round: await serializeRound(round, userId) };
  await recordDecision(roundId, userId, decision);
  const decisions = await listDecisions(roundId);
  const peer = peerId(round, userId);
  const peerDecision = decisions.find((item) => item.userId === peer)?.decision ?? null;

  if (decision === "next") {
    round.status = "ended";
    round.endedAt = new Date();
    await persistRound(round);
    await persistQueue({ userId, status: "waiting", joinedAt: new Date() });
    const paired = await tryPair(userId);
    return {
      success: true as const,
      advanced: true as const,
      matched: false as const,
      round: paired ? await serializeRound(paired, userId) : null,
      queued: !paired,
    };
  }

  if (decision === "extend") {
    if (round.extendCount >= SPEED_DATING_MAX_EXTENDS) {
      return { success: false as const, message: "This round already used its +3 minute extend." };
    }
    if (peerDecision === "extend") {
      round.extendCount += 1;
      round.endsAt = new Date(Math.max(Date.now(), new Date(round.endsAt).getTime()) + SPEED_DATING_EXTEND_MS);
      await persistRound(round);
      return { success: true as const, extended: true as const, matched: false as const, round: await serializeRound(round, userId) };
    }
    return { success: true as const, extended: false as const, waitingForPeer: true as const, matched: false as const, round: await serializeRound(round, userId) };
  }

  if (decision === "match" && peerDecision === "match") {
    const threadId = await unlockMatch(round);
    return {
      success: true as const,
      matched: true as const,
      badge: "Speed-Dating Match",
      threadId,
      round: await serializeRound(round, userId),
      disclosure: SPEED_DATING_DISCLOSURE,
    };
  }

  return { success: true as const, matched: false as const, waitingForPeer: decision === "match", round: await serializeRound(round, userId) };
}

export async function sendIcebreakerTip(userId: number, roundId: number, amount = ICEBREAKER_TIP_AMOUNT_SKY444T) {
  const rounds = await loadRounds();
  const round = rounds.find((item) => item.id === roundId) ?? memory.rounds.find((item) => item.id === roundId);
  if (!round || (round.userLowId !== userId && round.userHighId !== userId)) {
    return { success: false as const, message: "That speed-dating round is not yours." };
  }
  const live = await expireIfNeeded(round);
  if (live.status !== "active") return { success: false as const, message: "This 3-minute round has ended." };
  let split;
  try {
    split = splitIcebreakerTip(amount);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Invalid tip amount." };
  }
  const recipientId = peerId(live, userId);
  await ensureSocialSandboxCredits(userId);
  const debit = await debitSky444t(userId, split.amount, "speedDatingIcebreaker", String(roundId));
  if (!debit.success) return debit;
  if (split.creator > 0) await creditSky444t(recipientId, split.creator, "speedDatingIcebreakerReceived", String(userId));
  await withDb(async (db) => {
    await db.insert(economyRevenueLedger).values({
      userId,
      stream: "speed-dating-icebreaker",
      eventType: "icebreaker-tip",
      grossAmount: split.amount,
      platformAmount: split.platform,
      charityAmount: split.charity,
      counterpartyAmount: split.creator,
      unit: "SKY444T",
      ref: `${roundId}:${recipientId}`,
      sandbox: true,
    });
    return true;
  }, true);
  const goal = await incrementTipGoal({ creatorId: recipientId, senderId: userId, amount: split.amount, source: "icebreaker" });
  await sendSpeedDatingChat(userId, roundId, `Icebreaker tip · ${split.amount} SKY444T`);
  return {
    success: true as const,
    split,
    balance: debit.balance,
    goal,
    disclaimer: SPRINT80_DISCLAIMER,
  };
}

export async function forceExpireRoundForTests(roundId: number) {
  const round = memory.rounds.find((item) => item.id === roundId);
  if (!round) return;
  round.endsAt = new Date(Date.now() - 1000);
  await expireIfNeeded(round);
}
