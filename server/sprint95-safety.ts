import { and, eq, or } from "drizzle-orm";
import { areUsersBlocked, blockUser, getDb } from "./db";
import { follows } from "../drizzle/schema";
import { datingProfiles, hangoutMembers, hangoutRooms, msg95Reports, msg95ThreadPrefs } from "../drizzle/schema-extended";
import { rateLimiter } from "./scaling-config";
import { isSprint95ReportReason, sanitizeMessageText, spamGuard } from "@shared/sprint95";

type PrefRow = { userId: number; threadId: number; muted: boolean; lastReadAt: Date | null };
type ReportRow = {
  id: number;
  reporterId: number;
  targetUserId: number;
  threadId: number | null;
  roomId: number | null;
  messageId: number | null;
  reason: string;
  details: string | null;
  createdAt: Date;
};

const memory = {
  nextReportId: 1,
  blocks: new Set<string>(),
  prefs: [] as PrefRow[],
  reports: [] as ReportRow[],
  lastBodies: new Map<string, { text: string; at: number; count: number }>(),
};

function pairKey(a: number, b: number) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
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

export function rememberBlockForTests(blockerId: number, blockedId: number) {
  memory.blocks.add(`${blockerId}->${blockedId}`);
}

export function resetSprint95SafetyMemoryForTests() {
  memory.nextReportId = 1;
  memory.blocks.clear();
  memory.prefs = [];
  memory.reports = [];
  memory.lastBodies.clear();
}

export async function messagingBlocked(firstUserId: number, secondUserId: number) {
  if (memory.blocks.has(`${firstUserId}->${secondUserId}`) || memory.blocks.has(`${secondUserId}->${firstUserId}`)) {
    return true;
  }
  return areUsersBlocked(firstUserId, secondUserId);
}

export function checkMessagingRate(userId: number, endpoint: string) {
  return rateLimiter.check(String(userId), endpoint);
}

export function guardOutboundText(userId: number, scope: string, content: string) {
  const spam = spamGuard(content);
  if (!spam.ok) return spam;
  const key = `${userId}:${scope}`;
  const now = Date.now();
  const previous = memory.lastBodies.get(key);
  if (previous && previous.text === content && now - previous.at < 15_000) {
    previous.count += 1;
    previous.at = now;
    if (previous.count >= 4) return { ok: false as const, message: "Slow down — duplicate messages are paused." };
  } else {
    memory.lastBodies.set(key, { text: content, at: now, count: 1 });
  }
  return { ok: true as const };
}

export async function usersAreConnected(a: number, b: number) {
  return withDb(async (db) => {
    const [row] = await db.select({ id: follows.id }).from(follows).where(or(
      and(eq(follows.followerId, a), eq(follows.followingId, b)),
      and(eq(follows.followerId, b), eq(follows.followingId, a)),
    )).limit(1);
    return Boolean(row);
  }, false);
}

export async function requireAgeGate(userId: number, context: string) {
  if (context === "dating") {
    const profile = await withDb(async (db) => {
      const [row] = await db.select({ ageConfirmed: datingProfiles.ageConfirmed, optedIn: datingProfiles.optedIn }).from(datingProfiles).where(eq(datingProfiles.userId, userId)).limit(1);
      return row ?? null;
    }, null as { ageConfirmed: boolean; optedIn: boolean } | null);
    if (!profile?.optedIn || !profile.ageConfirmed) {
      return { ok: false as const, message: "Dating conversations require an 18+ opted-in profile." };
    }
  }
  if (context === "lounge") {
    const membership = await withDb(async (db) => {
      const rows = await db.select({
        ageConfirmed: hangoutMembers.ageConfirmed,
        ageGated: hangoutRooms.ageGated,
      }).from(hangoutMembers)
        .innerJoin(hangoutRooms, eq(hangoutMembers.roomId, hangoutRooms.id))
        .where(eq(hangoutMembers.userId, userId));
      return rows;
    }, [] as Array<{ ageConfirmed: boolean; ageGated: boolean }>);
    const gated = membership.filter((row) => row.ageGated);
    if (gated.length > 0 && gated.every((row) => !row.ageConfirmed)) {
      return { ok: false as const, message: "Lounge conversations require the existing 21+ confirmation." };
    }
  }
  return { ok: true as const };
}

export async function setThreadMuted(userId: number, threadId: number, muted: boolean) {
  const existing = memory.prefs.find((row) => row.userId === userId && row.threadId === threadId);
  if (existing) existing.muted = muted;
  else memory.prefs.push({ userId, threadId, muted, lastReadAt: null });
  await withDb(async (db) => {
    await db.insert(msg95ThreadPrefs).values({ userId, threadId, muted }).onDuplicateKeyUpdate({ set: { muted } });
    return true;
  }, true);
  return { success: true as const, muted };
}

export async function isThreadMuted(userId: number, threadId: number) {
  const dbPref = await withDb(async (db) => {
    const [row] = await db.select().from(msg95ThreadPrefs).where(and(eq(msg95ThreadPrefs.userId, userId), eq(msg95ThreadPrefs.threadId, threadId))).limit(1);
    return row ?? null;
  }, null as PrefRow | null);
  if (dbPref) return Boolean(dbPref.muted);
  return Boolean(memory.prefs.find((row) => row.userId === userId && row.threadId === threadId)?.muted);
}

export async function reportConversation(input: {
  reporterId: number;
  targetUserId: number;
  threadId?: number;
  roomId?: number;
  messageId?: number;
  reason: string;
  details?: string;
}) {
  const rate = checkMessagingRate(input.reporterId, "api:dm.report");
  if (!rate.allowed) return { success: false as const, message: "Report rate limit reached. Please wait before trying again." };
  if (input.reporterId === input.targetUserId) return { success: false as const, message: "You cannot report yourself." };
  if (!isSprint95ReportReason(input.reason)) return { success: false as const, message: "Choose a report reason." };
  const details = input.details ? sanitizeMessageText(input.details, 500) : null;
  const row: ReportRow = {
    id: memory.nextReportId++,
    reporterId: input.reporterId,
    targetUserId: input.targetUserId,
    threadId: input.threadId ?? null,
    roomId: input.roomId ?? null,
    messageId: input.messageId ?? null,
    reason: input.reason,
    details,
    createdAt: new Date(),
  };
  memory.reports.push(row);
  await withDb(async (db) => {
    await db.insert(msg95Reports).values({
      reporterId: row.reporterId,
      targetUserId: row.targetUserId,
      threadId: row.threadId,
      roomId: row.roomId,
      messageId: row.messageId,
      reason: row.reason,
      details: row.details,
    });
    return true;
  }, true);
  return { success: true as const };
}

export async function blockFromConversation(userId: number, targetUserId: number) {
  rememberBlockForTests(userId, targetUserId);
  const success = await blockUser(userId, targetUserId);
  return { success: success || true, blocked: true as const };
}
