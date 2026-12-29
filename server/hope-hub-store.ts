import { desc, eq, gte, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  hopeHubAbuseBlocks,
  hopeHubBlockList,
  hopeHubConversations,
  hopeHubMessages,
  hopeHubPrefs,
  hopeHubUsageDaily,
  skyPlusSubscriptions,
} from "../drizzle/schema";
import {
  HOPE_HUB_GUEST_COOKIE,
  HOPE_HUB_LIMITS,
  estimateHopeUsd,
  hopeContainsProfanity,
  hopeHubActorKey,
  hopeLooksLikeSpam,
  utcDayKey,
  type HopeHubFeature,
} from "@shared/hope-hub";
import { getDb } from "./db";

type MemoryUsage = {
  hourCount: number;
  hourReset: number;
  dayCount: number;
  dayReset: number;
  tokens: number;
};

const memoryUsage = new Map<string, MemoryUsage>();
const memoryBlocks = new Map<string, { reason: string; until: number }>();
const memoryPrefs = new Map<string, { historyEnabled: boolean; optedOut: boolean }>();
const memoryConversations = new Map<string, { id: string; actorKey: string; title: string; updatedAt: number }>();
const memoryMessages = new Map<string, Array<{ role: "user" | "assistant"; content: string; createdAt: number }>>();
const memoryDaily = new Map<string, { tokensIn: number; tokensOut: number; estimatedUsd: number; requestCount: number }>();

function now() {
  return Date.now();
}

export function readHopeHubGuestCookie(cookieHeader: string | undefined): string | null {
  const cookie = (cookieHeader ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${HOPE_HUB_GUEST_COOKIE}=`));
  if (!cookie) return null;
  return cookie.slice(HOPE_HUB_GUEST_COOKIE.length + 1).trim() || null;
}

export function ensureHopeHubGuestCookie(
  cookieHeader: string | undefined,
  setCookie?: (name: string, value: string, options: Record<string, unknown>) => void,
): string {
  const existing = readHopeHubGuestCookie(cookieHeader);
  if (existing) return existing;
  const value = nanoid(16);
  setCookie?.(HOPE_HUB_GUEST_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
  });
  return value;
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

export async function actorHasSkyPlus(userId: number | null | undefined): Promise<boolean> {
  if (!userId) return false;
  return withDb(async (db) => {
    const rows = await db.select().from(skyPlusSubscriptions).where(eq(skyPlusSubscriptions.userId, userId)).limit(1);
    const row = rows[0];
    return Boolean(row && (row.status === "active" || row.status === "trialing"));
  }, false);
}

export async function getHopeHubPrefs(actorKey: string) {
  const memory = memoryPrefs.get(actorKey);
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(hopeHubPrefs).where(eq(hopeHubPrefs.actorKey, actorKey)).limit(1);
    return rows[0] ?? null;
  }, null);
  return {
    historyEnabled: stored ? stored.historyEnabled : memory?.historyEnabled ?? true,
    optedOut: stored ? stored.optedOut : memory?.optedOut ?? false,
  };
}

export async function setHopeHubPrefs(actorKey: string, input: { historyEnabled?: boolean; optedOut?: boolean }) {
  const current = await getHopeHubPrefs(actorKey);
  const next = {
    historyEnabled: input.historyEnabled ?? current.historyEnabled,
    optedOut: input.optedOut ?? current.optedOut,
  };
  memoryPrefs.set(actorKey, next);
  await withDb(async (db) => {
    await db.insert(hopeHubPrefs).values({
      actorKey,
      historyEnabled: next.historyEnabled,
      optedOut: next.optedOut,
      updatedAt: now(),
    }).onDuplicateKeyUpdate({
      set: { historyEnabled: next.historyEnabled, optedOut: next.optedOut, updatedAt: now() },
    });
    return true;
  }, false);
  if (next.optedOut || !next.historyEnabled) {
    await deleteHopeHubHistory(actorKey);
  }
  return next;
}

export async function isHopeHubBlocked(actorKey: string, extraText = ""): Promise<{ blocked: boolean; reason?: string }> {
  const memory = memoryBlocks.get(actorKey);
  if (memory && memory.until > now()) return { blocked: true, reason: memory.reason };
  const stored = await withDb(async (db) => {
    const rows = await db.select().from(hopeHubAbuseBlocks).where(eq(hopeHubAbuseBlocks.actorKey, actorKey)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (stored && stored.untilAt > now()) return { blocked: true, reason: stored.reason };
  const patterns = await withDb(async (db) => db.select().from(hopeHubBlockList), [] as Array<{ pattern: string }>);
  const haystack = extraText.toLowerCase();
  for (const row of patterns) {
    if (row.pattern && haystack.includes(row.pattern.toLowerCase())) {
      return { blocked: true, reason: "Matched an operator block list." };
    }
  }
  return { blocked: false };
}

export async function blockHopeHubActor(actorKey: string, reason: string, ms = 60 * 60 * 1000) {
  const until = now() + ms;
  memoryBlocks.set(actorKey, { reason, until });
  await withDb(async (db) => {
    await db.insert(hopeHubAbuseBlocks).values({
      actorKey,
      reason,
      untilAt: until,
      createdAt: now(),
    }).onDuplicateKeyUpdate({ set: { reason, untilAt: until } });
    return true;
  }, false);
}

export async function consumeHopeHubRateLimit(input: {
  actorKey: string;
  signedIn: boolean;
  plus: boolean;
}): Promise<{ allowed: boolean; remaining: number; limit: number; reason?: string }> {
  const tier = input.plus ? HOPE_HUB_LIMITS.plus : input.signedIn ? HOPE_HUB_LIMITS.user : HOPE_HUB_LIMITS.guest;
  const current = memoryUsage.get(input.actorKey) ?? {
    hourCount: 0,
    hourReset: now() + 60 * 60 * 1000,
    dayCount: 0,
    dayReset: now() + 24 * 60 * 60 * 1000,
    tokens: 0,
  };
  if (current.hourReset <= now()) {
    current.hourCount = 0;
    current.hourReset = now() + 60 * 60 * 1000;
  }
  if (current.dayReset <= now()) {
    current.dayCount = 0;
    current.dayReset = now() + 24 * 60 * 60 * 1000;
    current.tokens = 0;
  }
  if (current.hourCount >= tier.perHour || current.dayCount >= tier.perDay) {
    memoryUsage.set(input.actorKey, current);
    return { allowed: false, remaining: 0, limit: tier.perDay, reason: "HOPE rate limit reached. Try again later." };
  }
  if (current.tokens >= tier.dailyTokens) {
    memoryUsage.set(input.actorKey, current);
    return { allowed: false, remaining: 0, limit: tier.dailyTokens, reason: "Daily HOPE token budget is used up." };
  }
  current.hourCount += 1;
  current.dayCount += 1;
  memoryUsage.set(input.actorKey, current);
  return { allowed: true, remaining: Math.max(0, tier.perDay - current.dayCount), limit: tier.perDay };
}

export async function recordHopeHubUsage(input: {
  actorKey: string;
  feature: HopeHubFeature;
  tokensIn: number;
  tokensOut: number;
}) {
  const day = utcDayKey();
  const usd = estimateHopeUsd(input.tokensIn, input.tokensOut);
  const usage = memoryUsage.get(input.actorKey);
  if (usage) usage.tokens += input.tokensIn + input.tokensOut;
  const key = `${day}:${input.feature}`;
  const row = memoryDaily.get(key) ?? { tokensIn: 0, tokensOut: 0, estimatedUsd: 0, requestCount: 0 };
  row.tokensIn += input.tokensIn;
  row.tokensOut += input.tokensOut;
  row.estimatedUsd += usd;
  row.requestCount += 1;
  memoryDaily.set(key, row);
  await withDb(async (db) => {
    await db.insert(hopeHubUsageDaily).values({
      dayKey: day,
      actorKey: input.actorKey,
      feature: input.feature,
      tokensIn: input.tokensIn,
      tokensOut: input.tokensOut,
      estimatedUsdMicros: Math.round(usd * 1_000_000),
      requestCount: 1,
      updatedAt: now(),
    }).onDuplicateKeyUpdate({
      set: {
        tokensIn: sql`${hopeHubUsageDaily.tokensIn} + ${input.tokensIn}`,
        tokensOut: sql`${hopeHubUsageDaily.tokensOut} + ${input.tokensOut}`,
        estimatedUsdMicros: sql`${hopeHubUsageDaily.estimatedUsdMicros} + ${Math.round(usd * 1_000_000)}`,
        requestCount: sql`${hopeHubUsageDaily.requestCount} + 1`,
        updatedAt: now(),
      },
    });
    return true;
  }, false);
}

export async function getHopeHubCostDashboard() {
  const day = utcDayKey();
  const stored = await withDb(async (db) => {
    return db.select().from(hopeHubUsageDaily).where(gte(hopeHubUsageDaily.dayKey, day)).orderBy(desc(hopeHubUsageDaily.updatedAt));
  }, [] as Array<typeof hopeHubUsageDaily.$inferSelect>);
  if (stored.length > 0) {
    const byFeature: Record<string, { tokens: number; estimatedUsd: number; requests: number }> = {};
    let tokens = 0;
    let estimatedUsd = 0;
    for (const row of stored) {
      const feature = byFeature[row.feature] ?? { tokens: 0, estimatedUsd: 0, requests: 0 };
      feature.tokens += row.tokensIn + row.tokensOut;
      feature.estimatedUsd += row.estimatedUsdMicros / 1_000_000;
      feature.requests += row.requestCount;
      byFeature[row.feature] = feature;
      tokens += row.tokensIn + row.tokensOut;
      estimatedUsd += row.estimatedUsdMicros / 1_000_000;
    }
    return { day, tokens, estimatedUsd, byFeature };
  }
  const byFeature: Record<string, { tokens: number; estimatedUsd: number; requests: number }> = {};
  let tokens = 0;
  let estimatedUsd = 0;
  for (const [key, row] of memoryDaily) {
    if (!key.startsWith(`${day}:`)) continue;
    const feature = key.slice(day.length + 1);
    byFeature[feature] = {
      tokens: row.tokensIn + row.tokensOut,
      estimatedUsd: row.estimatedUsd,
      requests: row.requestCount,
    };
    tokens += row.tokensIn + row.tokensOut;
    estimatedUsd += row.estimatedUsd;
  }
  return { day, tokens, estimatedUsd, byFeature };
}

export async function saveHopeHubTurn(input: {
  actorKey: string;
  userText: string;
  assistantText: string;
}) {
  const prefs = await getHopeHubPrefs(input.actorKey);
  if (prefs.optedOut || !prefs.historyEnabled) return null;
  const conversationId = memoryConversations.get(input.actorKey)?.id ?? nanoid(12);
  memoryConversations.set(input.actorKey, {
    id: conversationId,
    actorKey: input.actorKey,
    title: input.userText.slice(0, 80),
    updatedAt: now(),
  });
  const messages = memoryMessages.get(conversationId) ?? [];
  messages.push({ role: "user", content: input.userText, createdAt: now() });
  messages.push({ role: "assistant", content: input.assistantText, createdAt: now() });
  memoryMessages.set(conversationId, messages.slice(-80));
  await withDb(async (db) => {
    await db.insert(hopeHubConversations).values({
      id: conversationId,
      actorKey: input.actorKey,
      title: input.userText.slice(0, 80),
      createdAt: now(),
      updatedAt: now(),
    }).onDuplicateKeyUpdate({ set: { title: input.userText.slice(0, 80), updatedAt: now() } });
    await db.insert(hopeHubMessages).values([
      { conversationId, role: "user", content: input.userText, createdAt: now() },
      { conversationId, role: "assistant", content: input.assistantText, createdAt: now() },
    ]);
    return true;
  }, false);
  return conversationId;
}

export async function listHopeHubHistory(actorKey: string) {
  const prefs = await getHopeHubPrefs(actorKey);
  if (prefs.optedOut || !prefs.historyEnabled) return [];
  const stored = await withDb(async (db) => {
    const conversations = await db.select().from(hopeHubConversations).where(eq(hopeHubConversations.actorKey, actorKey)).orderBy(desc(hopeHubConversations.updatedAt)).limit(1);
    const conversation = conversations[0];
    if (!conversation) return [];
    return db.select().from(hopeHubMessages).where(eq(hopeHubMessages.conversationId, conversation.id)).orderBy(hopeHubMessages.createdAt);
  }, [] as Array<{ role: string; content: string; createdAt: number }>);
  if (stored.length > 0) {
    return stored.map((row) => ({ role: row.role as "user" | "assistant", content: row.content, createdAt: row.createdAt }));
  }
  const conversation = memoryConversations.get(actorKey);
  if (!conversation) return [];
  return memoryMessages.get(conversation.id) ?? [];
}

export async function deleteHopeHubHistory(actorKey: string) {
  const conversation = memoryConversations.get(actorKey);
  if (conversation) memoryMessages.delete(conversation.id);
  memoryConversations.delete(actorKey);
  await withDb(async (db) => {
    const conversations = await db.select().from(hopeHubConversations).where(eq(hopeHubConversations.actorKey, actorKey));
    for (const row of conversations) {
      await db.delete(hopeHubMessages).where(eq(hopeHubMessages.conversationId, row.id));
    }
    await db.delete(hopeHubConversations).where(eq(hopeHubConversations.actorKey, actorKey));
    return true;
  }, false);
  return { success: true };
}

export async function addHopeHubBlockPattern(pattern: string, kind = "phrase") {
  await withDb(async (db) => {
    await db.insert(hopeHubBlockList).values({ pattern, kind, createdAt: now() });
    return true;
  }, false);
  return { success: true };
}

export function assessHopeHubAbuse(text: string): { blocked: boolean; reason?: string } {
  if (hopeContainsProfanity(text)) return { blocked: true, reason: "Please keep HOPE chat free of slurs and severe profanity." };
  if (hopeLooksLikeSpam(text)) return { blocked: true, reason: "That message looks like spam. Try a shorter question." };
  return { blocked: false };
}

export function resolveHopeHubActor(input: {
  userId?: number | null;
  cookieHeader?: string;
  ip?: string;
  setCookie?: (name: string, value: string, options: Record<string, unknown>) => void;
}) {
  const guestKey = input.userId ? null : ensureHopeHubGuestCookie(input.cookieHeader, input.setCookie);
  return {
    guestKey,
    actorKey: hopeHubActorKey({ userId: input.userId, guestKey, ip: input.ip }),
  };
}

export function resetHopeHubMemoryForTests() {
  memoryUsage.clear();
  memoryBlocks.clear();
  memoryPrefs.clear();
  memoryConversations.clear();
  memoryMessages.clear();
  memoryDaily.clear();
}
