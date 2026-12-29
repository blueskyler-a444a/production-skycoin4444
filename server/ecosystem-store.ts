import { desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { ecosystemAnnouncements, emailTotp, emailTotpChallenges, posts, scorecardNotes } from "../drizzle/schema";
import { dropshipOrders } from "../drizzle/schema-extended";
import { decryptTotpSecret, encryptTotpSecret } from "./totp-crypto";
import { generateTotpSecret, totpOtpauthUrl, verifyTotp } from "@shared/totp";
import { splitSaleCents } from "@shared/commission";
import { getHomePulse } from "./home-pulse";

type MemoryTotp = { secret: string; enabled: boolean };
const memoryTotp = new Map<number, MemoryTotp>();
const memoryChallenges = new Map<string, { userId: number; expiresAt: number }>();
const memoryAnnouncements: Array<{ id: number; title: string; body: string; published: boolean; createdAt: Date }> = [];
const memoryNotes = new Map<string, string>();
let announcementSeq = 1;

export async function listPublishedAnnouncements() {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(ecosystemAnnouncements)
        .where(eq(ecosystemAnnouncements.published, true))
        .orderBy(desc(ecosystemAnnouncements.createdAt))
        .limit(8);
    } catch {
      return [];
    }
  }
  return memoryAnnouncements.filter((item) => item.published).slice(0, 8);
}

export async function upsertAnnouncement(input: { id?: number; title: string; body: string; published: boolean }) {
  const db = await getDb();
  if (db) {
    if (input.id) {
      await db
        .update(ecosystemAnnouncements)
        .set({ title: input.title, body: input.body, published: input.published })
        .where(eq(ecosystemAnnouncements.id, input.id));
      return { id: input.id };
    }
    const result = await db.insert(ecosystemAnnouncements).values({
      title: input.title,
      body: input.body,
      published: input.published,
    });
    return { id: Number(result[0]?.insertId ?? 0) };
  }
  if (input.id) {
    const row = memoryAnnouncements.find((item) => item.id === input.id);
    if (row) Object.assign(row, input);
    return { id: input.id };
  }
  const id = announcementSeq++;
  memoryAnnouncements.unshift({ id, title: input.title, body: input.body, published: input.published, createdAt: new Date() });
  return { id };
}

export async function listLiveActivity() {
  const events: Array<{ id: string; kind: string; label: string; detail: string; href: string }> = [];
  const db = await getDb();
  if (db) {
    try {
      const orders = await db.select().from(dropshipOrders).orderBy(desc(dropshipOrders.createdAt)).limit(4);
      for (const order of orders) {
        events.push({
          id: `order-${order.id}`,
          kind: "order",
          label: `Shop order #${order.id}`,
          detail: `Recorded sale ${((order.retailTotalCents ?? 0) / 100).toFixed(2)} USD`,
          href: "/orders",
        });
      }
    } catch {
      /* table may be empty or unmigrated */
    }
    try {
      const recentPosts = await db.select().from(posts).orderBy(desc(posts.createdAt)).limit(4);
      for (const post of recentPosts) {
        const snippet = (post.content || "New community post").slice(0, 80);
        events.push({
          id: `post-${post.id}`,
          kind: "post",
          label: "New community post",
          detail: snippet,
          href: "/social",
        });
      }
    } catch {
      /* ignore */
    }
  }

  try {
    const pulse = await getHomePulse();
    if (pulse.charityPot.mistakeJarSky444t > 0 || pulse.charityPot.impactPoints > 0) {
      events.push({
        id: "charity-pot",
        kind: "charity",
        label: "Charity pot",
        detail: `${pulse.charityPot.impactPoints} impact points recorded`,
        href: "/charity",
      });
    }
    for (const win of pulse.recentWins.slice(0, 3)) {
      events.push({
        id: win.id,
        kind: "game",
        label: win.label,
        detail: win.detail,
        href: win.href,
      });
    }
  } catch {
    /* pulse sources optional */
  }

  return { events: events.slice(0, 12) };
}

export async function commissionReport() {
  const db = await getDb();
  const rows: Array<{ id: number; saleCents: number; adminCents: number; supplierCents: number }> = [];
  if (db) {
    try {
      const orders = await db.select().from(dropshipOrders).orderBy(desc(dropshipOrders.createdAt)).limit(100);
      for (const order of orders) {
        const split = splitSaleCents(order.retailTotalCents ?? 0);
        rows.push({ id: order.id, saleCents: split.saleCents, adminCents: split.adminCents, supplierCents: split.supplierCents });
      }
    } catch {
      /* ignore */
    }
  }
  return { rows, disclaimer: "Calculation only. Payouts not yet automated." };
}

export async function getTotpRecord(userId: number) {
  const db = await getDb();
  if (db) {
    try {
      const [row] = await db.select().from(emailTotp).where(eq(emailTotp.userId, userId)).limit(1);
      if (!row) return null;
      return { secret: decryptTotpSecret(row.secretEnc), enabled: row.enabled };
    } catch {
      return memoryTotp.get(userId) ?? null;
    }
  }
  return memoryTotp.get(userId) ?? null;
}

export async function startTotp(userId: number, account: string) {
  const secret = generateTotpSecret();
  const db = await getDb();
  if (db) {
    try {
      await db
        .insert(emailTotp)
        .values({ userId, secretEnc: encryptTotpSecret(secret), enabled: false })
        .onDuplicateKeyUpdate({ set: { secretEnc: encryptTotpSecret(secret), enabled: false, confirmedAt: null } });
    } catch {
      memoryTotp.set(userId, { secret, enabled: false });
    }
  } else {
    memoryTotp.set(userId, { secret, enabled: false });
  }
  return { secret, otpauthUrl: totpOtpauthUrl(secret, account) };
}

export async function confirmTotp(userId: number, code: string) {
  const record = await getTotpRecord(userId);
  if (!record || !verifyTotp(record.secret, code)) return false;
  const db = await getDb();
  if (db) {
    try {
      await db.update(emailTotp).set({ enabled: true, confirmedAt: new Date() }).where(eq(emailTotp.userId, userId));
    } catch {
      memoryTotp.set(userId, { secret: record.secret, enabled: true });
    }
  } else {
    memoryTotp.set(userId, { secret: record.secret, enabled: true });
  }
  return true;
}

export async function disableTotp(userId: number, code: string) {
  const record = await getTotpRecord(userId);
  if (!record?.enabled || !verifyTotp(record.secret, code)) return false;
  const db = await getDb();
  if (db) {
    try {
      await db.delete(emailTotp).where(eq(emailTotp.userId, userId));
    } catch {
      memoryTotp.delete(userId);
    }
  } else {
    memoryTotp.delete(userId);
  }
  return true;
}

export async function isTotpEnabled(userId: number) {
  const record = await getTotpRecord(userId);
  return Boolean(record?.enabled);
}

export async function createTotpChallenge(userId: number) {
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  const db = await getDb();
  if (db) {
    try {
      await db.insert(emailTotpChallenges).values({ id, userId, expiresAt });
      return id;
    } catch {
      /* memory fallback */
    }
  }
  memoryChallenges.set(id, { userId, expiresAt: expiresAt.getTime() });
  return id;
}

export async function consumeTotpChallenge(id: string, code: string) {
  const db = await getDb();
  let userId: number | null = null;
  if (db) {
    try {
      const [row] = await db.select().from(emailTotpChallenges).where(eq(emailTotpChallenges.id, id)).limit(1);
      if (row && !row.consumedAt && row.expiresAt.getTime() > Date.now()) {
        userId = row.userId;
        await db.update(emailTotpChallenges).set({ consumedAt: new Date() }).where(eq(emailTotpChallenges.id, id));
      }
    } catch {
      /* memory fallback */
    }
  }
  if (userId == null) {
    const memory = memoryChallenges.get(id);
    if (memory && memory.expiresAt > Date.now()) {
      userId = memory.userId;
      memoryChallenges.delete(id);
    }
  }
  if (userId == null) return null;
  const record = await getTotpRecord(userId);
  if (!record?.enabled || !verifyTotp(record.secret, code)) return null;
  return userId;
}

export async function listScorecardNotes() {
  const db = await getDb();
  if (db) {
    try {
      const rows = await db.select().from(scorecardNotes);
      return Object.fromEntries(rows.map((row) => [row.category, row.notes]));
    } catch {
      return Object.fromEntries(memoryNotes);
    }
  }
  return Object.fromEntries(memoryNotes);
}

export async function saveScorecardNote(category: string, notes: string) {
  const db = await getDb();
  if (db) {
    try {
      await db
        .insert(scorecardNotes)
        .values({ category, notes })
        .onDuplicateKeyUpdate({ set: { notes } });
      return;
    } catch {
      /* memory fallback */
    }
  }
  memoryNotes.set(category, notes);
}
