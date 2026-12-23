import { and, eq } from "drizzle-orm";
import { getDb } from "./db";
import { pushNotificationPrefs, pushSubscriptions } from "../drizzle/schema-extended";
import {
  DEFAULT_PUSH_PREFS,
  PUSH_DEEP_LINKS,
  isSafePushEndpoint,
  isSafePushKey,
  normalizePushPrefs,
  type PushNotificationPrefs,
  type PushPrefKey,
} from "@shared/web-push";
import { getVapidPublicKey, sendWebPush, vapidConfigured } from "./web-push-crypto";
import { notificationPipeline } from "./realtime-engine";

type SubRow = {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string | null;
  createdAt: Date;
};

const memory = {
  subs: [] as SubRow[],
  prefs: new Map<number, PushNotificationPrefs>(),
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

export function validatePushSubscription(input: { endpoint: string; p256dh: string; auth: string }) {
  if (!isSafePushEndpoint(input.endpoint)) {
    return { success: false as const, message: "Push endpoint must be an https URL." };
  }
  if (!isSafePushKey(input.p256dh) || !isSafePushKey(input.auth)) {
    return { success: false as const, message: "Push subscription keys are invalid." };
  }
  return { success: true as const };
}

async function listUserSubs(userId: number): Promise<SubRow[]> {
  const dbRows = await withDb(async (db) => {
    return db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  }, [] as Array<typeof pushSubscriptions.$inferSelect>);
  if (dbRows.length > 0) {
    return dbRows.map((row) => ({
      userId: row.userId,
      endpoint: row.endpoint,
      p256dh: row.p256dh,
      auth: row.auth,
      userAgent: row.userAgent,
      createdAt: row.createdAt,
    }));
  }
  return memory.subs.filter((row) => row.userId === userId);
}

export async function registerPushSubscription(input: {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}) {
  const valid = validatePushSubscription(input);
  if (!valid.success) return valid;
  const row: SubRow = {
    userId: input.userId,
    endpoint: input.endpoint.trim(),
    p256dh: input.p256dh.trim(),
    auth: input.auth.trim(),
    userAgent: input.userAgent?.slice(0, 320) ?? null,
    createdAt: new Date(),
  };
  memory.subs = memory.subs.filter((item) => item.endpoint !== row.endpoint);
  memory.subs.push(row);
  await withDb(async (db) => {
    await db.insert(pushSubscriptions).values({
      userId: row.userId,
      endpoint: row.endpoint,
      p256dh: row.p256dh,
      auth: row.auth,
      userAgent: row.userAgent,
    }).onDuplicateKeyUpdate({
      set: {
        userId: row.userId,
        p256dh: row.p256dh,
        auth: row.auth,
        userAgent: row.userAgent,
      },
    });
    return true;
  }, false);
  return { success: true as const, vapidConfigured: vapidConfigured() };
}

export async function unregisterPushSubscription(userId: number, endpoint: string) {
  memory.subs = memory.subs.filter((row) => !(row.userId === userId && row.endpoint === endpoint));
  await withDb(async (db) => {
    await db.delete(pushSubscriptions).where(and(
      eq(pushSubscriptions.userId, userId),
      eq(pushSubscriptions.endpoint, endpoint),
    ));
    return true;
  }, false);
  return { success: true as const };
}

export async function getPushPrefs(userId: number): Promise<PushNotificationPrefs> {
  const cached = memory.prefs.get(userId);
  if (cached) return cached;
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(pushNotificationPrefs).where(eq(pushNotificationPrefs.userId, userId)).limit(1);
    return row ?? null;
  }, null);
  const prefs = dbRow
    ? normalizePushPrefs({
      tips: dbRow.tips,
      dms: dbRow.dms,
      calls: dbRow.calls,
      dating: dbRow.dating,
      boards: dbRow.boards,
    })
    : { ...DEFAULT_PUSH_PREFS };
  memory.prefs.set(userId, prefs);
  return prefs;
}

export async function setPushPrefs(userId: number, input: Partial<PushNotificationPrefs>) {
  const prefs = normalizePushPrefs({ ...(await getPushPrefs(userId)), ...input });
  memory.prefs.set(userId, prefs);
  await withDb(async (db) => {
    await db.insert(pushNotificationPrefs).values({ userId, ...prefs }).onDuplicateKeyUpdate({ set: prefs });
    return true;
  }, false);
  return prefs;
}

export async function getPushStatus(userId: number) {
  const subs = await listUserSubs(userId);
  return {
    vapidConfigured: vapidConfigured(),
    vapidPublicKey: vapidConfigured() ? getVapidPublicKey() : "",
    subscribed: subs.length > 0,
    subscriptionCount: subs.length,
    prefs: await getPushPrefs(userId),
    fallback: vapidConfigured() ? "web-push" : "in-app",
  };
}

async function deliverInApp(userId: number, title: string, body: string, url: string) {
  try {
    await notificationPipeline.send(userId, "system" as any, title, body, { actionUrl: url });
  } catch {
    // In-app fallback must never crash the request path.
  }
}

export async function sendPushToUser(input: {
  userId: number;
  title: string;
  body: string;
  url: string;
  pref?: PushPrefKey;
}) {
  try {
    if (input.pref) {
      const prefs = await getPushPrefs(input.userId);
      if (!prefs[input.pref]) {
        return { success: true as const, skipped: true as const, delivered: 0, fallback: false };
      }
    }
    const payload = { title: input.title, body: input.body, url: input.url };
    if (!vapidConfigured()) {
      await deliverInApp(input.userId, input.title, input.body, input.url);
      return { success: true as const, delivered: 0, fallback: true as const, vapidConfigured: false };
    }
    const subs = await listUserSubs(input.userId);
    if (subs.length === 0) {
      await deliverInApp(input.userId, input.title, input.body, input.url);
      return { success: true as const, delivered: 0, fallback: true as const, vapidConfigured: true };
    }
    let delivered = 0;
    for (const sub of subs) {
      try {
        const result = await sendWebPush({
          endpoint: sub.endpoint,
          p256dh: sub.p256dh,
          auth: sub.auth,
          payload,
        });
        if (result.success) delivered += 1;
        if ("gone" in result && result.gone) {
          await unregisterPushSubscription(input.userId, sub.endpoint);
        }
      } catch {
        // One bad subscription must not fail the rest.
      }
    }
    if (delivered === 0) {
      await deliverInApp(input.userId, input.title, input.body, input.url);
      return { success: true as const, delivered: 0, fallback: true as const, vapidConfigured: true };
    }
    return { success: true as const, delivered, fallback: false as const, vapidConfigured: true };
  } catch {
    await deliverInApp(input.userId, input.title, input.body, input.url);
    return { success: true as const, delivered: 0, fallback: true as const, vapidConfigured: vapidConfigured() };
  }
}

export async function sendTestPush(userId: number) {
  return sendPushToUser({
    userId,
    title: "Skycoin4444 test ping",
    body: "Push is wired. This $0-value community ping opened from your notification settings.",
    url: PUSH_DEEP_LINKS.test,
  });
}

export function resetPushMemoryForTests() {
  memory.subs = [];
  memory.prefs.clear();
}
