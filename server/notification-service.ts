/**
 * Canonical durable notification service.
 * The `notifications` table is the source of truth. In-app delivery is recorded
 * immediately. Email uses the existing Resend/SMTP provider for opted-in types.
 * Persistence errors are logged to Sentry and rethrown.
 */
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { notifications, users } from "../drizzle/schema";
import { notificationDeliveries, notificationPreferences } from "../drizzle/schema-extended";
import { sendAuthEmail } from "./email-provider";
import { captureServerException } from "./_core/sentry";
import { log } from "./_core/structured-log";

export const NOTIFICATION_TYPES = [
  "follow",
  "like",
  "comment",
  "mention",
  "repost",
  "donation",
  "achievement",
  "stream_live",
  "tournament",
  "system",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type DeliveryStatus = "delivered" | "failed" | "skipped" | "queued";

export type CreateNotificationInput = {
  userId: number;
  type: string;
  title: string;
  message: string;
  actorId?: number | null;
  targetType?: string | null;
  targetId?: number | null;
  href?: string | null;
  dedupeKey?: string | null;
  email?: boolean;
  kind?: string;
};

export type NotificationRecord = {
  id: number;
  userId: number;
  type: string;
  kind: string;
  title: string;
  message: string | null;
  actorId: number | null;
  targetType: string | null;
  targetId: number | null;
  href: string | null;
  readAt: Date | null;
  isRead: boolean;
  inAppStatus: string;
  emailStatus: string;
  createdAt: Date;
};

export type NotificationPreferences = {
  userId: number;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  emailTypes: string[];
};

const EMAIL_OPT_IN_TYPES = new Set(["donation", "system", "achievement", "mention"]);

function asType(value: string): NotificationType {
  return (NOTIFICATION_TYPES as readonly string[]).includes(value) ? (value as NotificationType) : "system";
}

function serialize(row: typeof notifications.$inferSelect): NotificationRecord {
  const readAt = row.readAt ?? (row.isRead ? row.createdAt : null);
  return {
    id: row.id,
    userId: row.userId,
    type: row.type,
    kind: row.kind || row.type,
    title: row.title,
    message: row.message,
    actorId: row.actorId ?? null,
    targetType: row.targetType ?? null,
    targetId: row.targetId ?? null,
    href: row.href ?? null,
    readAt,
    isRead: Boolean(readAt),
    inAppStatus: row.inAppStatus,
    emailStatus: row.emailStatus,
    createdAt: row.createdAt,
  };
}

async function requireDb() {
  const db = await getDb();
  if (!db) {
    const error = new Error("Notification database unavailable.");
    captureServerException(error, { area: "notifications" });
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Notification database unavailable." });
  }
  return db;
}

function report(error: unknown, context: Record<string, unknown>): never {
  captureServerException(error, { area: "notifications", ...context });
  log("error", "notifications.persist_failed", {
    message: error instanceof Error ? error.message : "unknown",
    ...context,
  });
  throw error instanceof TRPCError
    ? error
    : new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Could not persist notification.",
      });
}

export async function getNotificationPreferences(userId: number): Promise<NotificationPreferences> {
  const db = await requireDb();
  try {
    const [row] = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, userId)).limit(1);
    const emailTypes = Array.isArray(row?.emailTypes) ? (row!.emailTypes as string[]) : [];
    return {
      userId,
      inAppEnabled: row?.inAppEnabled ?? true,
      emailEnabled: row?.emailEnabled ?? false,
      emailTypes,
    };
  } catch (error) {
    report(error, { op: "getPreferences", userId });
  }
}

export async function updateNotificationPreferences(
  userId: number,
  updates: Partial<Omit<NotificationPreferences, "userId">>,
): Promise<NotificationPreferences> {
  const db = await requireDb();
  const current = await getNotificationPreferences(userId);
  const next = {
    userId,
    inAppEnabled: updates.inAppEnabled ?? current.inAppEnabled,
    emailEnabled: updates.emailEnabled ?? current.emailEnabled,
    emailTypes: updates.emailTypes ?? current.emailTypes,
  };
  try {
    await db
      .insert(notificationPreferences)
      .values({
        userId,
        inAppEnabled: next.inAppEnabled,
        emailEnabled: next.emailEnabled,
        emailTypes: next.emailTypes,
      })
      .onDuplicateKeyUpdate({
        set: {
          inAppEnabled: next.inAppEnabled,
          emailEnabled: next.emailEnabled,
          emailTypes: next.emailTypes,
        },
      });
    return next;
  } catch (error) {
    report(error, { op: "updatePreferences", userId });
  }
}

async function recordDelivery(notificationId: number, channel: string, status: DeliveryStatus, detail?: string) {
  const db = await requireDb();
  await db.insert(notificationDeliveries).values({
    notificationId,
    channel,
    status,
    detail: detail?.slice(0, 240) ?? null,
  });
}

async function deliverEmail(record: NotificationRecord, prefs: NotificationPreferences): Promise<DeliveryStatus> {
  const kind = record.kind || record.type;
  const optedIn = prefs.emailEnabled && (prefs.emailTypes.length === 0 ? EMAIL_OPT_IN_TYPES.has(kind) || EMAIL_OPT_IN_TYPES.has(record.type) : prefs.emailTypes.includes(kind) || prefs.emailTypes.includes(record.type));
  if (!optedIn) {
    await recordDelivery(record.id, "email", "skipped", "Email not opted in");
    return "skipped";
  }
  const db = await requireDb();
  const [user] = await db.select({ email: users.email, emailNormalized: users.emailNormalized }).from(users).where(eq(users.id, record.userId)).limit(1);
  const to = user?.emailNormalized || user?.email;
  if (!to) {
    await recordDelivery(record.id, "email", "skipped", "No email on account");
    return "skipped";
  }
  const sent = await sendAuthEmail({
    to,
    subject: record.title,
    text: record.message || record.title,
  });
  const status: DeliveryStatus = sent ? "delivered" : "failed";
  await recordDelivery(record.id, "email", status, sent ? undefined : "Email provider rejected or is not configured");
  if (!sent) {
    const error = new Error("Notification email delivery failed.");
    captureServerException(error, { area: "notifications", notificationId: record.id, channel: "email" });
    log("error", "notifications.email_failed", { notificationId: record.id });
  }
  return status;
}

export async function createNotification(input: CreateNotificationInput): Promise<NotificationRecord> {
  const db = await requireDb();
  const prefs = await getNotificationPreferences(input.userId);
  if (!prefs.inAppEnabled) {
    throw new TRPCError({ code: "FORBIDDEN", message: "In-app notifications are disabled for this account." });
  }
  const dedupeKey = input.dedupeKey?.trim() ? input.dedupeKey.trim().slice(0, 191) : null;
  try {
    if (dedupeKey) {
      const [existing] = await db
        .select()
        .from(notifications)
        .where(and(eq(notifications.userId, input.userId), eq(notifications.dedupeKey, dedupeKey)))
        .limit(1);
      if (existing) return serialize(existing);
    }
    const type = asType(input.type);
    await db.insert(notifications).values({
      userId: input.userId,
      type,
      title: input.title.slice(0, 200),
      message: input.message,
      actorId: input.actorId ?? null,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      isRead: false,
      readAt: null,
      dedupeKey,
      href: input.href ?? null,
      kind: (input.kind || input.type).slice(0, 64),
      inAppStatus: "delivered",
      emailStatus: "queued",
      createdAt: new Date(),
    });
    const [row] = dedupeKey
      ? await db.select().from(notifications).where(and(eq(notifications.userId, input.userId), eq(notifications.dedupeKey, dedupeKey))).limit(1)
      : await db.select().from(notifications).where(eq(notifications.userId, input.userId)).orderBy(desc(notifications.id)).limit(1);
    if (!row) {
      throw new Error("Notification insert did not return a row.");
    }
    await recordDelivery(row.id, "in_app", "delivered");
    let emailStatus: DeliveryStatus = "skipped";
    if (input.email !== false) {
      emailStatus = await deliverEmail(serialize(row), prefs);
    } else {
      await recordDelivery(row.id, "email", "skipped", "Caller skipped email");
    }
    await db.update(notifications).set({ emailStatus }).where(eq(notifications.id, row.id));
    const [fresh] = await db.select().from(notifications).where(eq(notifications.id, row.id)).limit(1);
    return serialize(fresh ?? row);
  } catch (error) {
    if (dedupeKey && error instanceof Error && /duplicate/i.test(error.message)) {
      const [existing] = await db
        .select()
        .from(notifications)
        .where(and(eq(notifications.userId, input.userId), eq(notifications.dedupeKey, dedupeKey)))
        .limit(1);
      if (existing) return serialize(existing);
    }
    report(error, { op: "create", userId: input.userId, type: input.type });
  }
}

export async function listNotifications(userId: number, options?: { limit?: number; offset?: number; unreadOnly?: boolean }) {
  const db = await requireDb();
  const limit = options?.limit ?? 50;
  const offset = options?.offset ?? 0;
  try {
    const conditions = [eq(notifications.userId, userId)];
    if (options?.unreadOnly) conditions.push(isNull(notifications.readAt));
    const rows = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset);
    return rows.map(serialize);
  } catch (error) {
    report(error, { op: "list", userId });
  }
}

export async function unreadNotificationCount(userId: number): Promise<number> {
  const db = await requireDb();
  try {
    const [row] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return Number(row?.count) || 0;
  } catch (error) {
    report(error, { op: "unreadCount", userId });
  }
}

export async function markNotificationRead(userId: number, notificationId: number): Promise<NotificationRecord | null> {
  const db = await requireDb();
  try {
    const now = new Date();
    await db
      .update(notifications)
      .set({ readAt: now, isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId), isNull(notifications.readAt)));
    const [row] = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
      .limit(1);
    return row ? serialize(row) : null;
  } catch (error) {
    report(error, { op: "markRead", userId, notificationId });
  }
}

export async function markAllNotificationsRead(userId: number): Promise<number> {
  const db = await requireDb();
  try {
    const unread = await unreadNotificationCount(userId);
    await db
      .update(notifications)
      .set({ readAt: new Date(), isRead: true })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
    return unread;
  } catch (error) {
    report(error, { op: "markAllRead", userId });
  }
}

export async function deleteNotification(userId: number, notificationId: number): Promise<boolean> {
  const db = await requireDb();
  try {
    await db.delete(notifications).where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
    return true;
  } catch (error) {
    report(error, { op: "delete", userId, notificationId });
  }
}
