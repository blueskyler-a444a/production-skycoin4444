import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { posts, users } from "../drizzle/schema";
import {
  communityEventRsvps,
  creatorLinkPages,
  sky444tLedger,
  supportTickets,
} from "../drizzle/schema-extended";
import { COMMUNITY_EVENTS, DEMO_CHIP_TOURNAMENTS } from "@shared/community-events";
import { RELEASE_CHANGELOG } from "@shared/release-changelog";
import { HELP_FAQS } from "@shared/help-faq";
import { SKY444T_TOKEN, isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { CHARITY_CAUSES } from "@shared/ecosystem-impact";
import { getImpactSummary, getUserSky444tBalance, listUserSky444tLedger, listWagerHistory } from "./ecosystem-pillars-store";
import { listRecentTips } from "./universal-tips-store";

type RsvpRow = { eventId: string; userId: number };
type TicketRow = { id: number; userId: number | null; email: string; topic: string; message: string; status: string; createdAt: Date };
type LinkPage = { userId: number; handle: string; headline: string; theme: string; links: Array<{ label: string; href: string }> };

const memory = {
  rsvps: [] as RsvpRow[],
  tickets: [] as TicketRow[],
  pages: [] as LinkPage[],
  nextTicketId: 1,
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

export async function listEvents(userId?: number | null) {
  const rsvps = await withDb(async (db) => {
    const rows = await db.select().from(communityEventRsvps);
    return rows.map((row) => ({ eventId: row.eventId, userId: row.userId }));
  }, memory.rsvps);
  return {
    events: COMMUNITY_EVENTS.map((event) => ({
      ...event,
      rsvpCount: rsvps.filter((row) => row.eventId === event.id).length,
      rsvped: Boolean(userId && rsvps.some((row) => row.eventId === event.id && row.userId === userId)),
    })),
    tournaments: DEMO_CHIP_TOURNAMENTS,
    disclaimer: "RSVP counts come from stored rows. Tournament prizes are demo chips with $0 cash value.",
  };
}

export async function rsvpEvent(userId: number, eventId: string) {
  const event = COMMUNITY_EVENTS.find((item) => item.id === eventId);
  if (!event) return { success: false as const, message: "Unknown event." };
  const already = memory.rsvps.some((row) => row.eventId === eventId && row.userId === userId);
  if (!already) memory.rsvps.push({ eventId, userId });
  await withDb(async (db) => {
    await db.insert(communityEventRsvps).values({ eventId, userId }).onDuplicateKeyUpdate({
      set: { userId },
    });
    return true;
  }, false);
  return { success: true as const, eventId };
}

export function publicChangelog() {
  return { entries: RELEASE_CHANGELOG, source: "merged-main-notes" as const };
}

export function publicHelp() {
  return { faqs: HELP_FAQS };
}

export async function submitSupportTicket(input: { userId?: number | null; email: string; topic: string; message: string }) {
  const email = input.email.trim().slice(0, 320);
  const topic = input.topic.trim().slice(0, 64) || "general";
  const message = input.message.trim().slice(0, 4000);
  if (!email.includes("@") || message.length < 12) {
    return { success: false as const, message: "A valid email and a message of at least 12 characters are required." };
  }
  if (/seed phrase|private key|password/i.test(message)) {
    return { success: false as const, message: "Do not include passwords, seed phrases, or private keys." };
  }
  const row: TicketRow = {
    id: memory.nextTicketId++,
    userId: input.userId ?? null,
    email,
    topic,
    message,
    status: "open",
    createdAt: new Date(),
  };
  memory.tickets.push(row);
  await withDb(async (db) => {
    const result = await db.insert(supportTickets).values({
      userId: input.userId ?? null,
      email,
      topic,
      message,
      status: "open",
    });
    return result;
  }, null);
  return { success: true as const, ticketId: row.id, status: "open" as const };
}

export async function walletOverview(userId: number) {
  const [balance, ledger, tips, wagers] = await Promise.all([
    getUserSky444tBalance(userId),
    listUserSky444tLedger(userId, 40),
    listRecentTips(40),
    listWagerHistory(userId),
  ]);
  const myTips = tips.filter((tip) => tip.senderId === userId || tip.recipientId === userId);
  return {
    balance,
    token: SKY444T_TOKEN,
    rewardsEnabled: isFinancialSandboxEnabled(),
    ledger,
    tips: myTips,
    wagers,
    disclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function charityTransparency() {
  const impact = await getImpactSummary();
  const ledgerCharity = await withDb(async (db) => {
    const rows = await db.select({
      total: sql<number>`COALESCE(SUM(${sky444tLedger.amount}), 0)`,
    }).from(sky444tLedger).where(eq(sky444tLedger.reason, "charityWager"));
    return Number(rows[0]?.total ?? 0);
  }, 0);
  return {
    causes: CHARITY_CAUSES,
    impact,
    recordedWagerDebits: Math.abs(ledgerCharity),
    disclaimer: "Totals come from recorded impact and ledger rows. Cash donation processing stays unpublished.",
  };
}

export async function charityWagerHistoryPublic(limit = 20) {
  const impact = await getImpactSummary();
  return {
    recentPoints: impact.totalPoints,
    byCause: impact.byCause ?? [],
    limit,
  };
}

export async function pinPost(userId: number, postId: number, pinned: boolean) {
  return withDb(async (db) => {
    const [post] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!post || post.authorId !== userId) return { success: false as const, message: "You can pin only your own post." };
    if (pinned) {
      await db.update(posts).set({ isPinned: false }).where(eq(posts.authorId, userId));
    }
    await db.update(posts).set({ isPinned: pinned }).where(and(eq(posts.id, postId), eq(posts.authorId, userId)));
    return { success: true as const, postId, pinned };
  }, { success: false as const, message: "Pinning needs the database." });
}

export async function listPinnedPosts(userId: number) {
  return withDb(async (db) => {
    return db.select().from(posts).where(and(eq(posts.authorId, userId), eq(posts.isPinned, true))).orderBy(desc(posts.createdAt)).limit(3);
  }, []);
}

function cleanHandle(handle: string) {
  return handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 50);
}

export async function saveLinkPage(userId: number, input: { handle: string; headline: string; theme: string; links: Array<{ label: string; href: string }> }) {
  const handle = cleanHandle(input.handle);
  if (handle.length < 3) return { success: false as const, message: "Handle must be at least 3 characters." };
  const links = input.links
    .map((link) => ({ label: link.label.trim().slice(0, 40), href: link.href.trim().slice(0, 200) }))
    .filter((link) => link.label && (/^https?:\/\//.test(link.href) || link.href.startsWith("/")))
    .slice(0, 8);
  const page: LinkPage = {
    userId,
    handle,
    headline: input.headline.trim().slice(0, 160) || "Links",
    theme: input.theme.trim().slice(0, 32) || "cyber",
    links,
  };
  memory.pages = memory.pages.filter((row) => row.userId !== userId && row.handle !== handle);
  memory.pages.push(page);
  await withDb(async (db) => {
    await db.insert(creatorLinkPages).values({
      userId,
      handle,
      headline: page.headline,
      theme: page.theme,
      linksJson: JSON.stringify(links),
    }).onDuplicateKeyUpdate({
      set: { handle, headline: page.headline, theme: page.theme, linksJson: JSON.stringify(links) },
    });
    return true;
  }, false);
  return { success: true as const, page };
}

export async function getLinkPageByHandle(handle: string) {
  const cleaned = cleanHandle(handle);
  const dbPage = await withDb(async (db) => {
    const [row] = await db.select().from(creatorLinkPages).where(eq(creatorLinkPages.handle, cleaned)).limit(1);
    if (!row) return null;
    return {
      userId: row.userId,
      handle: row.handle,
      headline: row.headline,
      theme: row.theme,
      links: JSON.parse(row.linksJson) as Array<{ label: string; href: string }>,
    };
  }, null as LinkPage | null);
  const page = dbPage ?? memory.pages.find((row) => row.handle === cleaned) ?? null;
  if (!page) return null;
  const profile = await withDb(async (db) => {
    const [row] = await db.select().from(users).where(eq(users.id, page.userId)).limit(1);
    return row ? { displayName: row.displayName || row.username || row.name, avatar: row.avatar, bio: row.bio } : null;
  }, null);
  return { ...page, profile };
}

export async function getMyLinkPage(userId: number) {
  const dbPage = await withDb(async (db) => {
    const [row] = await db.select().from(creatorLinkPages).where(eq(creatorLinkPages.userId, userId)).limit(1);
    if (!row) return null;
    return {
      userId: row.userId,
      handle: row.handle,
      headline: row.headline,
      theme: row.theme,
      links: JSON.parse(row.linksJson) as Array<{ label: string; href: string }>,
    };
  }, null as LinkPage | null);
  return dbPage ?? memory.pages.find((row) => row.userId === userId) ?? null;
}
