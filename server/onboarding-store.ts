import { eq } from "drizzle-orm";
import { onboardingProgress } from "../drizzle/schema";
import { isOnboardingInterest, suggestOnboardingActivity, type OnboardingInterest, type OnboardingStepId } from "@shared/onboarding-journey";
import { getDb } from "./db";

export type OnboardingState = {
  actorKey: string;
  step: OnboardingStepId;
  interests: OnboardingInterest[];
  completed: boolean;
  skipped: boolean;
  firstActivityHref: string | null;
  updatedAt: number;
};

const memory = new Map<string, OnboardingState>();

function emptyState(actorKey: string): OnboardingState {
  return {
    actorKey,
    step: "signup",
    interests: [],
    completed: false,
    skipped: false,
    firstActivityHref: null,
    updatedAt: Date.now(),
  };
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

export async function getOnboardingState(input: { actorKey: string; userId?: number | null }): Promise<OnboardingState> {
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(onboardingProgress).where(eq(onboardingProgress.actorKey, input.actorKey)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (stored) {
    const interests = Array.isArray(stored.interests) ? stored.interests.filter(isOnboardingInterest) : [];
    return {
      actorKey: stored.actorKey,
      step: (stored.step as OnboardingStepId) || "signup",
      interests,
      completed: stored.completed,
      skipped: stored.skipped,
      firstActivityHref: stored.firstActivityHref,
      updatedAt: stored.updatedAt,
    };
  }
  return memory.get(input.actorKey) ?? emptyState(input.actorKey);
}

export async function saveOnboardingState(input: {
  actorKey: string;
  userId?: number | null;
  step?: OnboardingStepId;
  interests?: string[];
  completed?: boolean;
  skipped?: boolean;
  firstActivityHref?: string | null;
}): Promise<OnboardingState> {
  const current = await getOnboardingState(input);
  const interests = (input.interests ?? current.interests).filter(isOnboardingInterest);
  const next: OnboardingState = {
    actorKey: input.actorKey,
    step: input.step ?? current.step,
    interests,
    completed: input.completed ?? current.completed,
    skipped: input.skipped ?? current.skipped,
    firstActivityHref: input.firstActivityHref === undefined
      ? current.firstActivityHref ?? (interests.length ? suggestOnboardingActivity(interests).href : null)
      : input.firstActivityHref,
    updatedAt: Date.now(),
  };
  memory.set(input.actorKey, next);
  await withDb(async (db) => {
    await db.insert(onboardingProgress).values({
      actorKey: next.actorKey,
      userId: input.userId ?? null,
      step: next.step,
      interests: next.interests,
      completed: next.completed,
      skipped: next.skipped,
      firstActivityHref: next.firstActivityHref,
      updatedAt: next.updatedAt,
    }).onDuplicateKeyUpdate({
      set: {
        userId: input.userId ?? null,
        step: next.step,
        interests: next.interests,
        completed: next.completed,
        skipped: next.skipped,
        firstActivityHref: next.firstActivityHref,
        updatedAt: next.updatedAt,
      },
    });
    return true;
  }, false);
  return next;
}

export function resetOnboardingMemoryForTests() {
  memory.clear();
}
