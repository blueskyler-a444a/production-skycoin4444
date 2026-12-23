import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { liveTipGoalContributions, liveTipGoals } from "../drizzle/schema-extended";
import { SPRINT80_DISCLAIMER, TIP_GOAL_MAX_TARGET, TIP_GOAL_MIN_TARGET } from "@shared/sprint80";

type GoalRow = {
  id: number;
  creatorId: number;
  title: string;
  targetAmount: number;
  currentAmount: number;
  rewardDescription: string;
  charityCause: string | null;
  status: string;
  createdAt: Date;
  completedAt: Date | null;
};

type ContributionRow = {
  id: number;
  goalId: number;
  senderId: number;
  amount: number;
  source: string;
  createdAt: Date;
};

const memory = {
  nextGoal: 1,
  nextContribution: 1,
  goals: [] as GoalRow[],
  contributions: [] as ContributionRow[],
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

function serializeGoal(goal: GoalRow) {
  const progressBps = goal.targetAmount > 0 ? Math.min(10_000, Math.floor((goal.currentAmount * 10_000) / goal.targetAmount)) : 0;
  return {
    ...goal,
    progressBps,
    progressPercent: Math.min(100, Math.round(progressBps / 100)),
    unlocked: goal.status === "completed" || goal.currentAmount >= goal.targetAmount,
    remaining: Math.max(0, goal.targetAmount - goal.currentAmount),
    disclaimer: SPRINT80_DISCLAIMER,
  };
}

export async function resetTipGoalMemoryForTests() {
  memory.nextGoal = 1;
  memory.nextContribution = 1;
  memory.goals = [];
  memory.contributions = [];
  await withDb(async (db) => {
    await db.delete(liveTipGoalContributions);
    await db.delete(liveTipGoals);
    return true;
  }, true);
}

export async function createTipGoal(input: {
  creatorId: number;
  title: string;
  targetAmount: number;
  rewardDescription: string;
  charityCause?: string | null;
}) {
  if (!Number.isInteger(input.targetAmount) || input.targetAmount < TIP_GOAL_MIN_TARGET || input.targetAmount > TIP_GOAL_MAX_TARGET) {
    return { success: false as const, message: `Target must be a whole SKY444T amount between ${TIP_GOAL_MIN_TARGET} and ${TIP_GOAL_MAX_TARGET}.` };
  }
  const title = input.title.trim().slice(0, 120);
  const rewardDescription = input.rewardDescription.trim().slice(0, 240);
  if (title.length < 3 || rewardDescription.length < 3) {
    return { success: false as const, message: "Title and reward description need at least 3 characters." };
  }
  const existingActive = await getActiveTipGoal(input.creatorId);
  if (existingActive) {
    return { success: false as const, message: "Finish or close the active tip goal before opening another." };
  }
  const row: GoalRow = {
    id: memory.nextGoal++,
    creatorId: input.creatorId,
    title,
    targetAmount: input.targetAmount,
    currentAmount: 0,
    rewardDescription,
    charityCause: input.charityCause?.trim().slice(0, 120) || null,
    status: "active",
    createdAt: new Date(),
    completedAt: null,
  };
  memory.goals.unshift(row);
  const insertedId = await withDb(async (db) => {
    const result = await db.insert(liveTipGoals).values({
      creatorId: row.creatorId,
      title: row.title,
      targetAmount: row.targetAmount,
      currentAmount: 0,
      rewardDescription: row.rewardDescription,
      charityCause: row.charityCause,
      status: "active",
    });
    return readInsertId(result);
  }, row.id);
  row.id = insertedId || row.id;
  return { success: true as const, goal: serializeGoal(row) };
}

async function loadGoals(): Promise<GoalRow[]> {
  const dbRows = await withDb(async (db) => db.select().from(liveTipGoals).orderBy(desc(liveTipGoals.createdAt)), [] as GoalRow[]);
  return dbRows.length > 0 ? dbRows : memory.goals;
}

export async function getActiveTipGoal(creatorId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(liveTipGoals).where(and(eq(liveTipGoals.creatorId, creatorId), eq(liveTipGoals.status, "active"))).limit(1);
    return row ?? null;
  }, null as GoalRow | null);
  const row = dbRow ?? memory.goals.find((goal) => goal.creatorId === creatorId && goal.status === "active") ?? null;
  return row ? serializeGoal(row) : null;
}

export async function listTipGoals(creatorId?: number | null) {
  const rows = await loadGoals();
  const filtered = creatorId ? rows.filter((goal) => goal.creatorId === creatorId) : rows.filter((goal) => goal.status === "active" || goal.status === "completed");
  return filtered.map(serializeGoal);
}

export async function closeTipGoal(creatorId: number, goalId: number) {
  const goals = await loadGoals();
  const goal = goals.find((item) => item.id === goalId) ?? memory.goals.find((item) => item.id === goalId);
  if (!goal || goal.creatorId !== creatorId) return { success: false as const, message: "Tip goal was not found." };
  if (goal.status !== "active") return { success: false as const, message: "That tip goal is already closed." };
  goal.status = "closed";
  const mem = memory.goals.find((item) => item.id === goalId);
  if (mem) mem.status = "closed";
  await withDb(async (db) => {
    await db.update(liveTipGoals).set({ status: "closed" }).where(eq(liveTipGoals.id, goalId));
    return true;
  }, true);
  return { success: true as const, goal: serializeGoal(goal) };
}

export async function incrementTipGoal(input: { creatorId: number; senderId: number; amount: number; source: string }) {
  if (!Number.isInteger(input.amount) || input.amount < 1) {
    return { success: false as const, message: "Contribution must be a positive whole SKY444T amount.", unlocked: false as const };
  }
  const active = await getActiveTipGoal(input.creatorId);
  if (!active) return { success: true as const, incremented: false as const, unlocked: false as const, goal: null };

  const contribution: ContributionRow = {
    id: memory.nextContribution++,
    goalId: active.id,
    senderId: input.senderId,
    amount: input.amount,
    source: input.source.slice(0, 32),
    createdAt: new Date(),
  };
  memory.contributions.unshift(contribution);

  const memGoal = memory.goals.find((goal) => goal.id === active.id);
  if (memGoal) {
    memGoal.currentAmount += input.amount;
    if (memGoal.currentAmount >= memGoal.targetAmount) {
      memGoal.status = "completed";
      memGoal.completedAt = new Date();
    }
  }

  const updated = await withDb(async (db) => {
    await db.insert(liveTipGoalContributions).values({
      goalId: active.id,
      senderId: input.senderId,
      amount: input.amount,
      source: contribution.source,
    });
    await db.update(liveTipGoals).set({
      currentAmount: sql`${liveTipGoals.currentAmount} + ${input.amount}`,
    }).where(and(eq(liveTipGoals.id, active.id), eq(liveTipGoals.status, "active")));
    const [row] = await db.select().from(liveTipGoals).where(eq(liveTipGoals.id, active.id)).limit(1);
    if (row && row.currentAmount >= row.targetAmount && row.status === "active") {
      await db.update(liveTipGoals).set({ status: "completed", completedAt: new Date() }).where(eq(liveTipGoals.id, active.id));
      return { ...row, status: "completed", completedAt: new Date() };
    }
    return row ?? null;
  }, memGoal ?? null);

  const goal = serializeGoal((updated as GoalRow | null) ?? memGoal ?? { ...active, currentAmount: active.currentAmount + input.amount });
  return {
    success: true as const,
    incremented: true as const,
    unlocked: goal.unlocked,
    celebration: goal.unlocked,
    goal,
  };
}
