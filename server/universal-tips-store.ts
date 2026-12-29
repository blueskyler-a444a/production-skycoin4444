import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { economyRevenueLedger, universalTips } from "../drizzle/schema-extended";
import {
  SOCIAL_SANDBOX_GRANT_SKY444T,
  UNIVERSAL_TIP_DISCLAIMER,
  isTipGiftBadge,
  isTipSurface,
  splitUniversalTip,
  type TipGiftBadge,
  type TipSurface,
} from "@shared/universal-tips";
import { creditSandboxAmount, creditSky444t, debitSky444t, getUserSky444tBalance, recordCharityImpact } from "./ecosystem-pillars-store";

type TipRow = {
  id: number;
  senderId: number;
  recipientId: number;
  amount: number;
  recipientAmount: number;
  platformAmount: number;
  charityAmount: number;
  surface: string;
  targetId: string | null;
  giftBadge: string | null;
  note: string | null;
  createdAt: Date;
};

const memory = {
  nextId: 1,
  tips: [] as TipRow[],
  grants: new Set<number>(),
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

export async function ensureSocialSandboxCredits(userId: number) {
  const balance = await getUserSky444tBalance(userId);
  if (balance >= SOCIAL_SANDBOX_GRANT_SKY444T) {
    return { success: true as const, amount: 0, balance, alreadyGranted: true, disclaimer: UNIVERSAL_TIP_DISCLAIMER };
  }
  if (memory.grants.has(userId) && balance > 0) {
    return { success: true as const, amount: 0, balance, alreadyGranted: true, disclaimer: UNIVERSAL_TIP_DISCLAIMER };
  }
  const needed = Math.max(0, SOCIAL_SANDBOX_GRANT_SKY444T - balance);
  if (needed < 1) {
    memory.grants.add(userId);
    return { success: true as const, amount: 0, balance, alreadyGranted: true, disclaimer: UNIVERSAL_TIP_DISCLAIMER };
  }
  const credited = await creditSandboxAmount(userId, needed, "socialSandboxGrant", "sprint71");
  if (!credited.success) return { ...credited, alreadyGranted: false, disclaimer: UNIVERSAL_TIP_DISCLAIMER };
  memory.grants.add(userId);
  return { success: true as const, amount: credited.amount, balance: credited.balance, alreadyGranted: false, disclaimer: UNIVERSAL_TIP_DISCLAIMER };
}

async function recipientExists(recipientId: number) {
  const found = await withDb(async (db) => {
    const rows = await db.select({ id: users.id }).from(users).where(eq(users.id, recipientId)).limit(1);
    return rows.length > 0;
  }, true);
  return found;
}

export async function sendUniversalTip(input: {
  senderId: number;
  recipientId: number;
  amount: number;
  surface: string;
  targetId?: string | null;
  giftBadge?: string | null;
  note?: string | null;
}) {
  if (input.senderId === input.recipientId) {
    return { success: false as const, message: "You cannot tip yourself." };
  }
  if (!isTipSurface(input.surface)) {
    return { success: false as const, message: "Unknown tip surface." };
  }
  if (input.giftBadge && !isTipGiftBadge(input.giftBadge)) {
    return { success: false as const, message: "Unknown gift badge." };
  }
  if (!(await recipientExists(input.recipientId))) {
    return { success: false as const, message: "Recipient was not found." };
  }
  let split;
  try {
    split = splitUniversalTip(input.amount);
  } catch (error) {
    return { success: false as const, message: error instanceof Error ? error.message : "Invalid tip amount." };
  }
  await ensureSocialSandboxCredits(input.senderId);
  const debit = await debitSky444t(input.senderId, split.amount, "universalTip", `${input.surface}:${input.targetId ?? ""}`);
  if (!debit.success) return debit;
  if (split.recipient > 0) {
    await creditSky444t(input.recipientId, split.recipient, "universalTipReceived", String(input.senderId));
  }
  const row: TipRow = {
    id: memory.nextId++,
    senderId: input.senderId,
    recipientId: input.recipientId,
    amount: split.amount,
    recipientAmount: split.recipient,
    platformAmount: split.platform,
    charityAmount: split.charity,
    surface: input.surface,
    targetId: input.targetId ?? null,
    giftBadge: (input.giftBadge as TipGiftBadge | null) ?? null,
    note: input.note?.slice(0, 240) ?? null,
    createdAt: new Date(),
  };
  memory.tips.unshift(row);
  const insertedId = await withDb(async (db) => {
    const result = await db.insert(universalTips).values({
      senderId: row.senderId,
      recipientId: row.recipientId,
      amount: row.amount,
      recipientAmount: row.recipientAmount,
      platformAmount: row.platformAmount,
      charityAmount: row.charityAmount,
      surface: row.surface,
      targetId: row.targetId,
      giftBadge: row.giftBadge,
      note: row.note,
    });
    await db.insert(economyRevenueLedger).values({
      userId: input.senderId,
      stream: "universal-tips",
      eventType: input.surface,
      grossAmount: split.amount,
      platformAmount: split.platform,
      charityAmount: split.charity,
      counterpartyAmount: split.recipient,
      unit: "SKY444T",
      ref: `${input.recipientId}:${input.targetId ?? ""}`,
      sandbox: true,
    });
    return Number((result as { insertId?: number }).insertId ?? row.id);
  }, row.id);
  row.id = insertedId || row.id;
  if (split.charity > 0) {
    await recordCharityImpact({
      userId: input.senderId,
      source: "tip",
      sourceRef: `${input.surface}:${input.targetId ?? ""}`,
      points: split.charity,
    });
    try {
      const growth = await import("./growth-store");
      await growth.safeGrowthHook(async () => {
        await growth.noteCharityContribution(input.senderId, split.charity, "tip");
      });
    } catch {
      // Charity champion tables may be unavailable before the growth migration.
    }
  }
  try {
    const habit = await import("./habit-loops-store");
    await habit.noteExternalCharity(input.senderId, split.charity, "tip", `tip:${row.id}`);
    if (split.amount >= 25) {
      await habit.recordTickerHighlight({
        sourceKey: `tip:${row.id}`,
        kind: "big-spoil",
        actorUserId: input.senderId,
        headline: `Big spoil: ${split.amount} SKY444T tipped on ${input.surface}`,
        amount: split.amount,
        href: "/social",
      });
    }
  } catch {
    // Habit-loop tables may lag a migration; the tip itself still records.
  }
  try {
    const starter = await import("./starter-quest-store");
    await starter.noteStarterTip(input.senderId);
  } catch {
    // Tips stay available if starter quest tables are not migrated yet.
  }
  try {
    const circle = await import("./charity-full-circle-store");
    await circle.noteTipRoundUp(input.senderId, String(row.id), split.amount, true);
  } catch {
    // Impact Points stay best-effort after sandbox tips.
  }
  try {
    const goals = await import("./tip-goal-store");
    await goals.incrementTipGoal({
      creatorId: input.recipientId,
      senderId: input.senderId,
      amount: split.amount,
      source: input.surface,
    });
  } catch {
    // Tip goals stay optional if Sprint 80 tables are not migrated yet.
  }
  try {
    const push = await import("./web-push-store");
    await push.sendPushToUser({
      userId: input.recipientId,
      title: "New SKY444T tip",
      body: `You received a ${split.amount} SKY444T sandbox tip.`,
      url: "/social",
      pref: "tips",
    });
  } catch {
    // Push delivery is fail-closed and must not undo a recorded tip.
  }
  let roundUp: Awaited<ReturnType<typeof import("./good-karma-store").noteEligibleCharityAction>> = null;
  try {
    const karma = await import("./good-karma-store");
    roundUp = await karma.noteEligibleCharityAction(input.senderId, "tip", split.amount, String(row.id));
  } catch {
    // Karma tables may be unavailable before the Sprint 77 migration.
  }
  return {
    success: true as const,
    tip: row,
    split,
    balance: await (await import("./ecosystem-pillars-store")).getUserSky444tBalance(input.senderId),
    disclaimer: UNIVERSAL_TIP_DISCLAIMER,
    roundUp,
  };
}

export async function listRecentTips(limit = 20) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(universalTips).orderBy(desc(universalTips.createdAt)).limit(limit);
  }, [] as TipRow[]);
  return dbRows.length > 0 ? dbRows : memory.tips.slice(0, limit);
}

export async function listLiveTips(streamId: string, sinceId = 0) {
  const rows = await listRecentTips(50);
  return rows.filter((row) => (row.surface === "live-stream" || row.surface === "live-chat") && String(row.targetId ?? "") === String(streamId) && row.id > sinceId);
}

export async function getTipMarginSummary() {
  const rows = await listRecentTips(500);
  const totals = rows.reduce(
    (acc, row) => ({
      gross: acc.gross + row.amount,
      recipient: acc.recipient + row.recipientAmount,
      platform: acc.platform + row.platformAmount,
      charity: acc.charity + row.charityAmount,
      count: acc.count + 1,
    }),
    { gross: 0, recipient: 0, platform: 0, charity: 0, count: 0 },
  );
  const dbTotals = await withDb(async (db) => {
    const [row] = await db.select({
      gross: sql<number>`COALESCE(SUM(${universalTips.amount}), 0)`,
      recipient: sql<number>`COALESCE(SUM(${universalTips.recipientAmount}), 0)`,
      platform: sql<number>`COALESCE(SUM(${universalTips.platformAmount}), 0)`,
      charity: sql<number>`COALESCE(SUM(${universalTips.charityAmount}), 0)`,
      count: sql<number>`COUNT(*)`,
    }).from(universalTips);
    return {
      gross: Number(row?.gross ?? 0),
      recipient: Number(row?.recipient ?? 0),
      platform: Number(row?.platform ?? 0),
      charity: Number(row?.charity ?? 0),
      count: Number(row?.count ?? 0),
    };
  }, totals);
  return {
    ...dbTotals,
    splitLabel: "85% recipient / 10% platform sustainability / 5% Charity Impact pool",
    disclaimer: UNIVERSAL_TIP_DISCLAIMER,
  };
}

export type { TipSurface };
