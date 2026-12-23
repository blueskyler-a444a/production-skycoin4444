import { and, eq } from "drizzle-orm";
import { getDb } from "./db";
import { starterQuestProgress } from "../drizzle/schema-extended";
import {
  STARTER_QUEST_STEPS,
  STARTER_QUEST_TOTAL_SKY444T,
  STARTER_QUEST_TOTAL_XP,
  isStarterQuestStepId,
  starterQuestById,
  type StarterQuestStepId,
} from "@shared/starter-quests";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";

type ProgressRow = {
  userId: number;
  stepId: StarterQuestStepId;
  completed: boolean;
  claimed: boolean;
  completedAt: Date | null;
  claimedAt: Date | null;
};

const memory = {
  rows: new Map<string, ProgressRow>(),
};

function key(userId: number, stepId: string) {
  return `${userId}:${stepId}`;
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

async function loadRow(userId: number, stepId: StarterQuestStepId): Promise<ProgressRow> {
  const cached = memory.rows.get(key(userId, stepId));
  if (cached) return cached;
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(starterQuestProgress).where(and(
      eq(starterQuestProgress.userId, userId),
      eq(starterQuestProgress.stepId, stepId),
    )).limit(1);
    return row ?? null;
  }, null);
  const mapped: ProgressRow = dbRow
    ? {
      userId,
      stepId,
      completed: dbRow.completed,
      claimed: dbRow.claimed,
      completedAt: dbRow.completedAt,
      claimedAt: dbRow.claimedAt,
    }
    : { userId, stepId, completed: false, claimed: false, completedAt: null, claimedAt: null };
  memory.rows.set(key(userId, stepId), mapped);
  return mapped;
}

async function saveRow(row: ProgressRow) {
  memory.rows.set(key(row.userId, row.stepId), row);
  await withDb(async (db) => {
    await db.insert(starterQuestProgress).values({
      userId: row.userId,
      stepId: row.stepId,
      completed: row.completed,
      claimed: row.claimed,
      completedAt: row.completedAt,
      claimedAt: row.claimedAt,
    }).onDuplicateKeyUpdate({
      set: {
        completed: row.completed,
        claimed: row.claimed,
        completedAt: row.completedAt,
        claimedAt: row.claimedAt,
      },
    });
    return true;
  }, false);
}

export async function completeStarterStep(userId: number, stepId: StarterQuestStepId) {
  const row = await loadRow(userId, stepId);
  if (row.completed) return row;
  const next = { ...row, completed: true, completedAt: new Date() };
  await saveRow(next);
  return next;
}

export async function noteStarterEngagement(userId: number, action: string) {
  if (action === "charityWager" || action === "gamingPlay") {
    await completeStarterStep(userId, "spin-charity-wager");
  }
  if (action === "boardPost" || action === "boardReply" || action === "socialPost") {
    await completeStarterStep(userId, "post-or-reply-board");
  }
}

export async function noteStarterTip(userId: number) {
  await completeStarterStep(userId, "send-first-tip");
}

export async function noteStarterDating(userId: number) {
  await completeStarterStep(userId, "explore-dating");
}

export async function noteStarterSignup(userId: number) {
  await completeStarterStep(userId, "save-pgp-key");
}

export async function getStarterProgress(userId: number | null) {
  if (!userId) {
    return {
      signedIn: false as const,
      visible: false,
      completedCount: 0,
      claimedCount: 0,
      totalSky444t: STARTER_QUEST_TOTAL_SKY444T,
      totalXp: STARTER_QUEST_TOTAL_XP,
      steps: STARTER_QUEST_STEPS.map((step) => ({ ...step, completed: false, claimed: false })),
      disclaimer: SKY444T_TOKEN.disclaimer,
    };
  }
  await noteStarterSignup(userId);
  const steps = [];
  for (const step of STARTER_QUEST_STEPS) {
    const row = await loadRow(userId, step.id);
    steps.push({ ...step, completed: row.completed, claimed: row.claimed });
  }
  const claimedCount = steps.filter((step) => step.claimed).length;
  const completedCount = steps.filter((step) => step.completed).length;
  return {
    signedIn: true as const,
    visible: claimedCount < STARTER_QUEST_STEPS.length,
    completedCount,
    claimedCount,
    totalSky444t: STARTER_QUEST_TOTAL_SKY444T,
    totalXp: STARTER_QUEST_TOTAL_XP,
    steps,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function claimStarterStep(userId: number, stepId: string) {
  if (!isStarterQuestStepId(stepId)) {
    return { success: false as const, message: "Unknown starter quest step." };
  }
  const step = starterQuestById(stepId);
  const row = await loadRow(userId, stepId);
  if (!row.completed) {
    return { success: false as const, message: "Finish this starter step before claiming the sandbox reward." };
  }
  if (row.claimed) {
    return {
      success: true as const,
      alreadyClaimed: true,
      amount: 0,
      xp: 0,
      balance: await getUserSky444tBalance(userId),
      disclaimer: SKY444T_TOKEN.disclaimer,
    };
  }
  const credited = await creditSandboxAmount(userId, step.rewardSky444t, "starterQuestReward", stepId);
  if (!credited.success) return credited;
  await saveRow({ ...row, claimed: true, claimedAt: new Date() });
  try {
    const engagement = await import("./engagement-store");
    await engagement.safeRecordEngagement(userId, "dailySignIn");
  } catch {
    // XP from the starter claim is best-effort if engagement tables are unavailable.
  }
  return {
    success: true as const,
    alreadyClaimed: false,
    amount: credited.amount,
    xp: step.rewardXp,
    balance: credited.balance,
    stepId,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export function resetStarterQuestMemoryForTests() {
  memory.rows.clear();
}
