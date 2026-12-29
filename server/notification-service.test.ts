import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { notifications, users } from "../drizzle/schema";
import {
  createNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadNotificationCount,
  updateNotificationPreferences,
} from "./notification-service";

const USER_ID = 910455;

async function seedUser() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_URL is required for notification integration tests");
  const [existing] = await db.select().from(users).where(eq(users.id, USER_ID)).limit(1);
  if (!existing) {
    await db.insert(users).values({
      id: USER_ID,
      openId: "notify-test-user",
      name: "notify-test-user",
      username: "notify_test_user",
      loginMethod: "email",
    });
  }
  await db.delete(notifications).where(eq(notifications.userId, USER_ID));
}

describe("canonical notification service", () => {
  afterEach(async () => {
    const db = await getDb();
    if (db) await db.delete(notifications).where(eq(notifications.userId, USER_ID));
  });

  it("persists to the notifications table and unifies unread state on readAt", async () => {
    await seedUser();
    const created = await createNotification({
      userId: USER_ID,
      type: "system",
      title: "Hello",
      message: "Durable body",
      dedupeKey: "test:hello",
      email: false,
    });
    expect(created.id).toBeGreaterThan(0);
    expect(created.readAt).toBeNull();
    expect(created.isRead).toBe(false);
    expect(created.inAppStatus).toBe("delivered");
    expect(await unreadNotificationCount(USER_ID)).toBe(1);

    const again = await createNotification({
      userId: USER_ID,
      type: "system",
      title: "Hello",
      message: "Durable body",
      dedupeKey: "test:hello",
      email: false,
    });
    expect(again.id).toBe(created.id);

    const marked = await markNotificationRead(USER_ID, created.id);
    expect(marked?.readAt).toBeTruthy();
    expect(marked?.isRead).toBe(true);
    expect(await unreadNotificationCount(USER_ID)).toBe(0);
    const listed = await listNotifications(USER_ID);
    expect(listed[0]?.readAt).toBeTruthy();
  });

  it("marks all rows read and stores preferences", async () => {
    await seedUser();
    await createNotification({ userId: USER_ID, type: "like", title: "A", message: "one", email: false });
    await createNotification({ userId: USER_ID, type: "follow", title: "B", message: "two", email: false });
    expect(await markAllNotificationsRead(USER_ID)).toBe(2);
    const prefs = await updateNotificationPreferences(USER_ID, { emailEnabled: true, emailTypes: ["system"] });
    expect(prefs.emailEnabled).toBe(true);
    expect(prefs.emailTypes).toEqual(["system"]);
  });
});
