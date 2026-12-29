import { and, desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  sky444tAccountFreezes,
  sky444tAuditLog,
  sky444tDailyUsage,
  sky444tIdempotency,
  sky444tLedger,
  sky444tStakePositions,
  sky444tSwapCredits,
  sky444tWagerAttestations,
} from "../drizzle/schema-extended";
import {
  TOKEN_DAILY_LIMITS,
  TOKEN_RATE_LIMITS,
  TOKEN_STAKING_APR_LABEL,
  TOKEN_STAKING_POOLS,
  TOKEN_SWAP_PAIRS,
  isPayoutsEnabled,
  isTokenFiatSalesEnabled,
  isTokenRewardsEnabled,
  isTokenStakingEnabled,
  isTokenSwapsEnabled,
  isTokenTipsEnabled,
  isTokenTransfersEnabled,
  isTokenWagersEnabled,
  isWalletEnabled,
} from "@shared/token-features";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import {
  applyLedgerDelta,
  previewSwap,
  previewTipSplit,
  previewTransfer,
  stakingRewardForElapsed,
} from "@shared/token-ledger-math";
import { creditSky444t, debitSky444t, getUserSky444tBalance } from "./ecosystem-pillars-store";

type LedgerAction = "rewards" | "tips" | "transfers" | "staking" | "swaps" | "wagers";

type MemoryFreeze = { userId: number; frozen: boolean; reason: string; actorUserId: number };
type MemoryAudit = {
  id: number;
  actorUserId: number | null;
  targetUserId: number | null;
  action: string;
  amount: number;
  ledgerRef: string | null;
  detail: string | null;
  createdAt: Date;
};
type MemoryStake = {
  id: number;
  userId: number;
  poolId: string;
  amount: number;
  aprBps: number;
  lockDays: number;
  status: "active" | "withdrawn";
  rewardsClaimed: number;
  startedAt: Date;
  unlocksAt: Date;
};

const memory = {
  locks: new Map<number, Promise<void>>(),
  rate: new Map<number, number[]>(),
  idempotency: new Map<string, unknown>(),
  freezes: new Map<number, MemoryFreeze>(),
  audit: [] as MemoryAudit[],
  daily: new Map<string, { amount: number; actionCount: number }>(),
  attestations: new Set<number>(),
  stakes: [] as MemoryStake[],
  nextStakeId: 1,
  nextAuditId: 1,
  tCredits: new Map<number, number>(),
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

function utcDayStamp(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

async function withUserLock<T>(userId: number, fn: () => Promise<T>): Promise<T> {
  const previous = memory.locks.get(userId) ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  memory.locks.set(userId, previous.then(() => current));
  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (memory.locks.get(userId) === current) memory.locks.delete(userId);
  }
}

function checkRateLimit(userId: number) {
  const now = Date.now();
  const windowStart = now - TOKEN_RATE_LIMITS.windowMs;
  const stamps = (memory.rate.get(userId) ?? []).filter((stamp) => stamp >= windowStart);
  if (stamps.length >= TOKEN_RATE_LIMITS.maxActions) {
    return { ok: false as const, message: "Too many SKY444T actions. Wait a minute and try again." };
  }
  stamps.push(now);
  memory.rate.set(userId, stamps);
  return { ok: true as const };
}

async function writeAudit(entry: Omit<MemoryAudit, "id" | "createdAt">) {
  const row: MemoryAudit = { ...entry, id: memory.nextAuditId++, createdAt: new Date() };
  memory.audit.unshift(row);
  await withDb(async (db) => {
    await db.insert(sky444tAuditLog).values({
      actorUserId: entry.actorUserId,
      targetUserId: entry.targetUserId,
      action: entry.action,
      amount: entry.amount,
      ledgerRef: entry.ledgerRef,
      detail: entry.detail,
    });
    return true;
  }, false);
}

export async function isAccountFrozen(userId: number) {
  const dbFrozen = await withDb(async (db) => {
    const rows = await db.select().from(sky444tAccountFreezes).where(eq(sky444tAccountFreezes.userId, userId)).limit(1);
    return rows[0]?.frozen ?? false;
  }, false);
  return dbFrozen || Boolean(memory.freezes.get(userId)?.frozen);
}

async function assertNotFrozen(userId: number) {
  if (await isAccountFrozen(userId)) {
    return { success: false as const, message: "This SKY444T account is frozen. Contact an admin." };
  }
  return { success: true as const };
}

async function readIdempotent<T>(userId: number, key: string | undefined): Promise<T | null> {
  if (!key) return null;
  const memoryHit = memory.idempotency.get(`${userId}:${key}`);
  if (memoryHit) return memoryHit as T;
  return withDb(async (db) => {
    const rows = await db.select().from(sky444tIdempotency)
      .where(and(eq(sky444tIdempotency.userId, userId), eq(sky444tIdempotency.idempotencyKey, key)))
      .limit(1);
    if (!rows[0]) return null;
    return JSON.parse(rows[0].resultJson) as T;
  }, null);
}

async function writeIdempotent(userId: number, key: string | undefined, action: string, result: unknown) {
  if (!key) return;
  memory.idempotency.set(`${userId}:${key}`, result);
  await withDb(async (db) => {
    await db.insert(sky444tIdempotency).values({
      userId,
      idempotencyKey: key.slice(0, 80),
      action,
      resultJson: JSON.stringify(result),
    });
    return true;
  }, false);
}

async function consumeDailyLimit(userId: number, action: LedgerAction, amount: number) {
  const dayStamp = utcDayStamp();
  const key = `${userId}:${dayStamp}:${action}`;
  const current = memory.daily.get(key) ?? { amount: 0, actionCount: 0 };
  const dbCurrent = await withDb(async (db) => {
    const rows = await db.select().from(sky444tDailyUsage)
      .where(and(
        eq(sky444tDailyUsage.userId, userId),
        eq(sky444tDailyUsage.dayStamp, dayStamp),
        eq(sky444tDailyUsage.action, action),
      ))
      .limit(1);
    return rows[0] ? { amount: rows[0].amount, actionCount: rows[0].actionCount } : current;
  }, current);
  const nextAmount = dbCurrent.amount + amount;
  const nextCount = dbCurrent.actionCount + 1;
  if (nextAmount > TOKEN_DAILY_LIMITS[action] || nextCount > TOKEN_DAILY_LIMITS.actions) {
    return { success: false as const, message: `Daily ${action} limit reached for SKY444T.` };
  }
  memory.daily.set(key, { amount: nextAmount, actionCount: nextCount });
  await withDb(async (db) => {
    await db.insert(sky444tDailyUsage).values({
      userId,
      dayStamp,
      action,
      amount: nextAmount,
      actionCount: nextCount,
    }).onDuplicateKeyUpdate({
      set: { amount: nextAmount, actionCount: nextCount },
    });
    return true;
  }, false);
  return { success: true as const };
}

export async function resolveRecipient(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const id = Number(trimmed);
    const found = await withDb(async (db) => {
      const rows = await db.select({ id: users.id, username: users.username, name: users.name }).from(users).where(eq(users.id, id)).limit(1);
      return rows[0] ?? null;
    }, { id, username: null, name: null });
    return found;
  }
  return withDb(async (db) => {
    const rows = await db.select({ id: users.id, username: users.username, name: users.name }).from(users).where(eq(users.username, trimmed)).limit(1);
    return rows[0] ?? null;
  }, null);
}

export async function getWalletSnapshot(userId: number | null) {
  const enabled = isWalletEnabled();
  if (!userId) {
    return {
      enabled,
      signedIn: false,
      balance: 0,
      frozen: false,
      tCreditBalance: 0,
      token: SKY444T_TOKEN,
      label: SKY444T_TOKEN.disclaimer,
      recent: [] as Array<{ amount: number; reason: string; ref: string | null; createdAt: Date }>,
    };
  }
  const balance = await getUserSky444tBalance(userId);
  const recent = await listLedger(userId, 20);
  return {
    enabled,
    signedIn: true,
    balance,
    frozen: await isAccountFrozen(userId),
    tCreditBalance: await getTCreditBalance(userId),
    token: SKY444T_TOKEN,
    label: SKY444T_TOKEN.disclaimer,
    recent,
  };
}

export async function listLedger(userId: number, limit = 20) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(sky444tLedger).where(eq(sky444tLedger.userId, userId)).orderBy(desc(sky444tLedger.createdAt)).limit(limit);
    return rows.map((row) => ({ amount: row.amount, reason: row.reason, ref: row.ref, createdAt: row.createdAt }));
  }, null);
  if (dbRows) return dbRows;
  return [];
}

async function getTCreditBalance(userId: number) {
  const dbBalance = await withDb(async (db) => {
    const rows = await db.select().from(sky444tSwapCredits).where(eq(sky444tSwapCredits.userId, userId)).limit(1);
    return rows[0]?.tCreditBalance ?? 0;
  }, Number.NaN);
  if (Number.isFinite(dbBalance)) return dbBalance;
  return memory.tCredits.get(userId) ?? 0;
}

async function setTCreditBalance(userId: number, balance: number) {
  if (balance < 0) throw new Error("tCREDIT balance cannot go negative.");
  memory.tCredits.set(userId, balance);
  await withDb(async (db) => {
    await db.insert(sky444tSwapCredits).values({ userId, tCreditBalance: balance }).onDuplicateKeyUpdate({
      set: { tCreditBalance: balance },
    });
    return true;
  }, false);
}

export async function transferSky444t(input: {
  fromUserId: number;
  to: string;
  amount: number;
  idempotencyKey?: string;
}) {
  if (!isTokenTransfersEnabled()) {
    return { success: false as const, message: "SKY444T transfers are turned off." };
  }
  const replay = await readIdempotent<any>(input.fromUserId, input.idempotencyKey);
  if (replay) return replay;
  const rate = checkRateLimit(input.fromUserId);
  if (!rate.ok) return { success: false as const, message: rate.message };
  const frozen = await assertNotFrozen(input.fromUserId);
  if (!frozen.success) return frozen;

  return withUserLock(input.fromUserId, async () => {
    const recipient = await resolveRecipient(input.to);
    if (!recipient) return { success: false as const, message: "Recipient was not found." };
    if (recipient.id === input.fromUserId) return { success: false as const, message: "You cannot transfer SKY444T to yourself." };
    if (await isAccountFrozen(recipient.id)) return { success: false as const, message: "Recipient account is frozen." };

    let preview;
    try {
      preview = previewTransfer(await getUserSky444tBalance(input.fromUserId), input.amount);
    } catch (error) {
      return { success: false as const, message: error instanceof Error ? error.message : "Invalid transfer." };
    }
    const limit = await consumeDailyLimit(input.fromUserId, "transfers", input.amount);
    if (!limit.success) return limit;

    const debit = await debitSky444t(input.fromUserId, input.amount, "transferOut", `to:${recipient.id}`);
    if (!debit.success) return debit;
    const credit = await creditSky444t(recipient.id, input.amount, "transferIn", `from:${input.fromUserId}`);
    if (!credit.success) {
      await creditSky444t(input.fromUserId, input.amount, "transferRollback", `to:${recipient.id}`);
      return { success: false as const, message: "Transfer could not be completed." };
    }
    const senderBalance = await getUserSky444tBalance(input.fromUserId);
    if (senderBalance < 0 || senderBalance !== preview.senderAfter) {
      // Re-read after the locked debit; never leave a negative sender balance.
      if (senderBalance < 0) {
        await creditSky444t(input.fromUserId, Math.abs(senderBalance), "transferRepair", `to:${recipient.id}`);
      }
    }
    const result = {
      success: true as const,
      amount: input.amount,
      recipientId: recipient.id,
      senderBalance: await getUserSky444tBalance(input.fromUserId),
      recipientBalance: await getUserSky444tBalance(recipient.id),
    };
    await writeAudit({
      actorUserId: input.fromUserId,
      targetUserId: recipient.id,
      action: "transfer",
      amount: input.amount,
      ledgerRef: input.idempotencyKey ?? null,
      detail: `SKY444T transfer to user ${recipient.id}`,
    });
    await writeIdempotent(input.fromUserId, input.idempotencyKey, "transfer", result);
    return result;
  });
}

export async function tipSky444t(input: {
  fromUserId: number;
  recipientId: number;
  amount: number;
  idempotencyKey?: string;
}) {
  if (!isTokenTipsEnabled()) {
    return { success: false as const, message: "SKY444T tips are turned off." };
  }
  const replay = await readIdempotent<any>(input.fromUserId, input.idempotencyKey);
  if (replay) return replay;
  const rate = checkRateLimit(input.fromUserId);
  if (!rate.ok) return { success: false as const, message: rate.message };
  const frozen = await assertNotFrozen(input.fromUserId);
  if (!frozen.success) return frozen;
  if (input.fromUserId === input.recipientId) return { success: false as const, message: "You cannot tip yourself." };

  return withUserLock(input.fromUserId, async () => {
    let split;
    try {
      split = previewTipSplit(input.amount);
    } catch (error) {
      return { success: false as const, message: error instanceof Error ? error.message : "Invalid tip." };
    }
    const limit = await consumeDailyLimit(input.fromUserId, "tips", input.amount);
    if (!limit.success) return limit;
    const debit = await debitSky444t(input.fromUserId, split.amount, "tipOut", `to:${input.recipientId}`);
    if (!debit.success) return debit;
    if (split.recipient > 0) await creditSky444t(input.recipientId, split.recipient, "tipIn", `from:${input.fromUserId}`);
    const result = {
      success: true as const,
      split,
      senderBalance: await getUserSky444tBalance(input.fromUserId),
    };
    await writeAudit({
      actorUserId: input.fromUserId,
      targetUserId: input.recipientId,
      action: "tip",
      amount: input.amount,
      ledgerRef: input.idempotencyKey ?? null,
      detail: "SKY444T tip",
    });
    await writeIdempotent(input.fromUserId, input.idempotencyKey, "tip", result);
    return result;
  });
}

export async function stakeSky444t(input: {
  userId: number;
  poolId: string;
  amount: number;
  idempotencyKey?: string;
}) {
  if (!isTokenStakingEnabled()) {
    return { success: false as const, message: "SKY444T staking is turned off." };
  }
  const replay = await readIdempotent<any>(input.userId, input.idempotencyKey);
  if (replay) return replay;
  const pool = TOKEN_STAKING_POOLS.find((item) => item.id === input.poolId);
  if (!pool) return { success: false as const, message: "Unknown staking pool." };
  const rate = checkRateLimit(input.userId);
  if (!rate.ok) return { success: false as const, message: rate.message };
  const frozen = await assertNotFrozen(input.userId);
  if (!frozen.success) return frozen;

  return withUserLock(input.userId, async () => {
    const limit = await consumeDailyLimit(input.userId, "staking", input.amount);
    if (!limit.success) return limit;
    const debit = await debitSky444t(input.userId, input.amount, "stakeLock", pool.id);
    if (!debit.success) return debit;
    const startedAt = new Date();
    const unlocksAt = new Date(startedAt.getTime() + pool.lockDays * 24 * 60 * 60 * 1000);
    const position: MemoryStake = {
      id: memory.nextStakeId++,
      userId: input.userId,
      poolId: pool.id,
      amount: input.amount,
      aprBps: pool.aprBps,
      lockDays: pool.lockDays,
      status: "active",
      rewardsClaimed: 0,
      startedAt,
      unlocksAt,
    };
    memory.stakes.push(position);
    const insertedId = await withDb(async (db) => {
      const result = await db.insert(sky444tStakePositions).values({
        userId: position.userId,
        poolId: position.poolId,
        amount: position.amount,
        aprBps: position.aprBps,
        lockDays: position.lockDays,
        status: position.status,
        rewardsClaimed: 0,
        startedAt,
        unlocksAt,
      });
      return Number((result as { insertId?: number }).insertId ?? position.id);
    }, position.id);
    position.id = insertedId || position.id;
    const result = {
      success: true as const,
      position,
      aprLabel: TOKEN_STAKING_APR_LABEL,
      balance: await getUserSky444tBalance(input.userId),
    };
    await writeAudit({
      actorUserId: input.userId,
      targetUserId: input.userId,
      action: "stake",
      amount: input.amount,
      ledgerRef: String(position.id),
      detail: `${pool.label} · ${TOKEN_STAKING_APR_LABEL}`,
    });
    await writeIdempotent(input.userId, input.idempotencyKey, "stake", result);
    return result;
  });
}

export async function listStakePositions(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(sky444tStakePositions).where(eq(sky444tStakePositions.userId, userId)).orderBy(desc(sky444tStakePositions.startedAt));
  }, null);
  const rows = dbRows ?? memory.stakes.filter((row) => row.userId === userId);
  return rows.map((row) => {
    const startedAt = new Date(row.startedAt);
    const pending = Math.max(0, stakingRewardForElapsed(row.amount, row.aprBps, Date.now() - startedAt.getTime()) - row.rewardsClaimed);
    return {
      ...row,
      pendingRewards: pending,
      aprLabel: TOKEN_STAKING_APR_LABEL,
      unlocked: Date.now() >= new Date(row.unlocksAt).getTime(),
    };
  });
}

export async function claimStakeRewards(userId: number, positionId: number) {
  if (!isTokenStakingEnabled()) return { success: false as const, message: "SKY444T staking is turned off." };
  const frozen = await assertNotFrozen(userId);
  if (!frozen.success) return frozen;
  return withUserLock(userId, async () => {
    const positions = await listStakePositions(userId);
    const position = positions.find((row) => row.id === positionId);
    if (!position || position.status !== "active") return { success: false as const, message: "Stake position was not found." };
    if (position.pendingRewards < 1) return { success: false as const, message: "No testnet rewards to claim yet.", amount: 0 };
    const credit = await creditSky444t(userId, position.pendingRewards, "stakeReward", String(positionId));
    if (!credit.success) return credit;
    const claimed = position.rewardsClaimed + position.pendingRewards;
    const memoryRow = memory.stakes.find((row) => row.id === positionId);
    if (memoryRow) memoryRow.rewardsClaimed = claimed;
    await withDb(async (db) => {
      await db.update(sky444tStakePositions).set({ rewardsClaimed: claimed }).where(eq(sky444tStakePositions.id, positionId));
      return true;
    }, false);
    await writeAudit({
      actorUserId: userId,
      targetUserId: userId,
      action: "stakeReward",
      amount: position.pendingRewards,
      ledgerRef: String(positionId),
      detail: TOKEN_STAKING_APR_LABEL,
    });
    return { success: true as const, amount: position.pendingRewards, balance: await getUserSky444tBalance(userId), aprLabel: TOKEN_STAKING_APR_LABEL };
  });
}

export async function unstakeSky444t(userId: number, positionId: number) {
  if (!isTokenStakingEnabled()) return { success: false as const, message: "SKY444T staking is turned off." };
  const frozen = await assertNotFrozen(userId);
  if (!frozen.success) return frozen;
  return withUserLock(userId, async () => {
    const positions = await listStakePositions(userId);
    const position = positions.find((row) => row.id === positionId);
    if (!position || position.status !== "active") return { success: false as const, message: "Stake position was not found." };
    if (!position.unlocked) return { success: false as const, message: "This stake is still locked." };
    if (position.pendingRewards > 0) {
      await creditSky444t(userId, position.pendingRewards, "stakeReward", String(positionId));
    }
    await creditSky444t(userId, position.amount, "unstake", String(positionId));
    const memoryRow = memory.stakes.find((row) => row.id === positionId);
    if (memoryRow) memoryRow.status = "withdrawn";
    await withDb(async (db) => {
      await db.update(sky444tStakePositions).set({ status: "withdrawn", rewardsClaimed: position.rewardsClaimed + position.pendingRewards }).where(eq(sky444tStakePositions.id, positionId));
      return true;
    }, false);
    await writeAudit({
      actorUserId: userId,
      targetUserId: userId,
      action: "unstake",
      amount: position.amount,
      ledgerRef: String(positionId),
      detail: "SKY444T unstake",
    });
    return { success: true as const, amount: position.amount, balance: await getUserSky444tBalance(userId) };
  });
}

export async function swapSky444t(input: {
  userId: number;
  from: string;
  to: string;
  amount: number;
  idempotencyKey?: string;
}) {
  if (!isTokenSwapsEnabled()) return { success: false as const, message: "SKY444T testnet swaps are turned off." };
  if (EXTERNAL_BLOCKED.has(input.from) || EXTERNAL_BLOCKED.has(input.to)) {
    return { success: false as const, message: "TRUMP, DOGE, and other external assets cannot be swapped for SKY444T." };
  }
  const pair = TOKEN_SWAP_PAIRS.find((item) => item.from === input.from && item.to === input.to);
  if (!pair) return { success: false as const, message: "Only the SKY444T ↔ tCREDIT Sepolia testnet pair is available." };
  const replay = await readIdempotent<any>(input.userId, input.idempotencyKey);
  if (replay) return replay;
  const rate = checkRateLimit(input.userId);
  if (!rate.ok) return { success: false as const, message: rate.message };
  const frozen = await assertNotFrozen(input.userId);
  if (!frozen.success) return frozen;

  return withUserLock(input.userId, async () => {
    let preview;
    try {
      preview = previewSwap(input.amount, pair.rate);
    } catch (error) {
      return { success: false as const, message: error instanceof Error ? error.message : "Invalid swap." };
    }
    const limit = await consumeDailyLimit(input.userId, "swaps", input.amount);
    if (!limit.success) return limit;
    if (input.from === "SKY444T") {
      const debit = await debitSky444t(input.userId, preview.spent, "swapOut", "tCREDIT");
      if (!debit.success) return debit;
      await setTCreditBalance(input.userId, (await getTCreditBalance(input.userId)) + preview.received);
    } else {
      const current = await getTCreditBalance(input.userId);
      if (current < preview.spent) return { success: false as const, message: "Insufficient tCREDIT testnet balance." };
      await setTCreditBalance(input.userId, current - preview.spent);
      await creditSky444t(input.userId, preview.received, "swapIn", "tCREDIT");
    }
    const result = {
      success: true as const,
      spent: preview.spent,
      received: preview.received,
      from: input.from,
      to: input.to,
      sky444tBalance: await getUserSky444tBalance(input.userId),
      tCreditBalance: await getTCreditBalance(input.userId),
    };
    await writeAudit({
      actorUserId: input.userId,
      targetUserId: input.userId,
      action: "swap",
      amount: input.amount,
      ledgerRef: input.idempotencyKey ?? null,
      detail: `${input.from} -> ${input.to} testnet`,
    });
    await writeIdempotent(input.userId, input.idempotencyKey, "swap", result);
    return result;
  });
}

const EXTERNAL_BLOCKED = new Set(["TRUMP", "DOGE", "BTC", "ETH", "USDT", "SKY4", "SKY444"]);

export async function attestWagerAge(userId: number, attestedAdult: boolean) {
  if (!attestedAdult) return { success: false as const, message: "Confirm you are 18 or older before a SKY444T wager." };
  memory.attestations.add(userId);
  await withDb(async (db) => {
    await db.insert(sky444tWagerAttestations).values({ userId, attestedAdult: true }).onDuplicateKeyUpdate({
      set: { attestedAdult: true },
    });
    return true;
  }, false);
  await writeAudit({
    actorUserId: userId,
    targetUserId: userId,
    action: "wagerAttest",
    amount: 0,
    ledgerRef: null,
    detail: "18+ self-attestation",
  });
  return { success: true as const };
}

export async function hasWagerAttestation(userId: number) {
  if (memory.attestations.has(userId)) return true;
  return withDb(async (db) => {
    const rows = await db.select().from(sky444tWagerAttestations).where(eq(sky444tWagerAttestations.userId, userId)).limit(1);
    return Boolean(rows[0]?.attestedAdult);
  }, false);
}

export async function assertWagerAllowed(userId: number) {
  if (!isTokenWagersEnabled()) {
    return { success: false as const, message: "SKY444T wagers are turned off. Demo chips stay available." };
  }
  if (!(await hasWagerAttestation(userId))) {
    return { success: false as const, message: "Confirm you are 18 or older before the first SKY444T wager.", needsAttestation: true as const };
  }
  const frozen = await assertNotFrozen(userId);
  if (!frozen.success) return frozen;
  return { success: true as const };
}

export async function freezeAccount(actorUserId: number, userId: number, frozen: boolean, reason: string) {
  memory.freezes.set(userId, { userId, frozen, reason: reason.slice(0, 240), actorUserId });
  await withDb(async (db) => {
    await db.insert(sky444tAccountFreezes).values({
      userId,
      frozen,
      reason: reason.slice(0, 240),
      actorUserId,
    }).onDuplicateKeyUpdate({
      set: { frozen, reason: reason.slice(0, 240), actorUserId },
    });
    return true;
  }, false);
  await writeAudit({
    actorUserId,
    targetUserId: userId,
    action: frozen ? "freeze" : "unfreeze",
    amount: 0,
    ledgerRef: null,
    detail: reason.slice(0, 240),
  });
  return { success: true as const, userId, frozen };
}

export async function reverseLedgerEntry(actorUserId: number, userId: number, amount: number, reason: string) {
  if (!Number.isInteger(amount) || amount === 0) {
    return { success: false as const, message: "Reverse amount must be a non-zero whole SKY444T value." };
  }
  return withUserLock(userId, async () => {
    if (amount > 0) {
      const debit = await debitSky444t(userId, amount, "adminReverse", reason.slice(0, 80));
      if (!debit.success) return debit;
    } else {
      await creditSky444t(userId, Math.abs(amount), "adminReverse", reason.slice(0, 80));
    }
    await writeAudit({
      actorUserId,
      targetUserId: userId,
      action: "reverse",
      amount,
      ledgerRef: reason.slice(0, 80),
      detail: reason.slice(0, 240),
    });
    return { success: true as const, balance: await getUserSky444tBalance(userId) };
  });
}

export async function listAuditLog(limit = 50) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(sky444tAuditLog).orderBy(desc(sky444tAuditLog.createdAt)).limit(limit);
  }, null);
  return dbRows ?? memory.audit.slice(0, limit);
}

export async function awardEarnSource(userId: number, source: "dailyStreak" | "gameWin" | "charity" | "post" | "lesson", ref: string) {
  if (!isTokenRewardsEnabled()) {
    return { success: false as const, message: "SKY444T rewards are turned off.", amount: 0 };
  }
  const amounts = { dailyStreak: 4, gameWin: 8, charity: 3, post: 5, lesson: 2 } as const;
  const amount = amounts[source];
  const limit = await consumeDailyLimit(userId, "rewards", amount);
  if (!limit.success) return { ...limit, amount: 0 };
  const { awardSky444tOnce } = await import("./ecosystem-pillars-store");
  const reason = source === "dailyStreak" ? "gamingStreak" : source === "gameWin" ? "gamingMilestone" : source === "lesson" ? "studyLesson" : source === "post" ? "socialPost" : "socialEngage";
  const awarded = await awardSky444tOnce(userId, reason, `${source}:${ref}`);
  if (awarded.success && awarded.amount > 0) {
    await writeAudit({
      actorUserId: userId,
      targetUserId: userId,
      action: "reward",
      amount: awarded.amount,
      ledgerRef: `${source}:${ref}`,
      detail: source,
    });
  }
  return awarded;
}

export function fiatSalesBlocked() {
  return !isTokenFiatSalesEnabled();
}

export function payoutsBlocked() {
  return !isPayoutsEnabled();
}

export function resetTokenLedgerMemoryForTests() {
  memory.locks.clear();
  memory.rate.clear();
  memory.idempotency.clear();
  memory.freezes.clear();
  memory.audit = [];
  memory.daily.clear();
  memory.attestations.clear();
  memory.stakes = [];
  memory.nextStakeId = 1;
  memory.nextAuditId = 1;
  memory.tCredits.clear();
}

export { applyLedgerDelta };
