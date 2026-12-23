import { desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { viralShareEvents } from "../drizzle/schema-extended";
import { referralInviteUrl, shareCopyForCertificate, shareCopyForCharity, shareCopyForWin } from "@shared/sprint81-fair";

type ShareRow = { userId: number; kind: string; headline: string; referralHandle: string; createdAt: Date };

const memory: ShareRow[] = [];

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>, fallback: T): Promise<T> {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await fn(db);
  } catch {
    return fallback;
  }
}

export async function resolveShareHandle(userId: number) {
  return withDb(async (db) => {
    const [row] = await db.select({ username: users.username, name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
    return row?.username || row?.name || `user-${userId}`;
  }, `user-${userId}`);
}

export async function buildViralShare(input: {
  userId: number;
  kind: "crash-win" | "certificate" | "charity";
  origin: string;
  multiplier?: number;
  charity?: number;
  trackTitle?: string;
  charityTotal?: number;
}) {
  const handle = await resolveShareHandle(input.userId);
  const inviteUrl = referralInviteUrl(input.origin, handle);
  const headline = input.kind === "crash-win"
    ? shareCopyForWin({ multiplier: input.multiplier ?? 1, charity: input.charity ?? 0 })
    : input.kind === "certificate"
      ? shareCopyForCertificate(input.trackTitle ?? "Sky School")
      : shareCopyForCharity(input.charityTotal ?? 0);
  const row: ShareRow = { userId: input.userId, kind: input.kind, headline, referralHandle: handle, createdAt: new Date() };
  memory.push(row);
  await withDb(async (db) => {
    await db.insert(viralShareEvents).values(row);
    return true;
  }, true);
  return {
    headline,
    inviteUrl,
    handle,
    xIntent: `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${headline} ${inviteUrl}`)}`,
  };
}

export async function recentShares(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(viralShareEvents).where(eq(viralShareEvents.userId, userId)).orderBy(desc(viralShareEvents.createdAt)), [] as ShareRow[]);
  return (dbRows.length > 0 ? dbRows : memory.filter((row) => row.userId === userId)).slice(0, 10);
}

export function resetViralMemoryForTests() {
  memory.length = 0;
}
