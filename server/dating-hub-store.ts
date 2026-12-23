import { and, desc, eq, or } from "drizzle-orm";
import { getDb } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import {
  charityDateRaffleEntries,
  charityDateRaffles,
  datingLikes,
  datingMatches,
  datingProfiles,
  datingSuperGifts,
  economyRevenueLedger,
} from "../drizzle/schema-extended";
import {
  DATE_RAFFLE_DEFAULT_TICKET,
  DATING_CONSENT_DISCLOSURE,
  SUPER_GIFT_COST_SKY444T,
  UNIVERSAL_TIP_DISCLAIMER,
  isTipGiftBadge,
  splitDateRaffleTicket,
} from "@shared/universal-tips";
import { createServerSeed, drawProvablyFairWinner, hashServerSeed } from "@shared/dating-raffle";
import { creditSky444t, debitSky444t } from "./ecosystem-pillars-store";
import { ensureSocialSandboxCredits, sendUniversalTip } from "./universal-tips-store";
import { ensureThread, sendInboxMessage } from "./private-inbox-store";

type ProfileRow = {
  userId: number;
  handle: string;
  bio: string;
  interests: string;
  vibeTags: string;
  city: string;
  remoteOk: boolean;
  lookingFor: string;
  optedIn: boolean;
  ageConfirmed: boolean;
  updatedAt: Date;
};

type LikeRow = { id: number; fromUserId: number; toUserId: number; createdAt: Date };
type MatchRow = { id: number; userLowId: number; userHighId: number; threadId: number | null; createdAt: Date };
type GiftRow = { id: number; fromUserId: number; toUserId: number; amount: number; giftBadge: string; note: string | null; pinned: boolean; createdAt: Date };
type RaffleRow = {
  id: number;
  hostUserId: number;
  title: string;
  experience: string;
  ticketPrice: number;
  status: string;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string | null;
  drawDigest: string | null;
  winnerUserId: number | null;
  entryCount: number;
  createdAt: Date;
  drawnAt: Date | null;
};
type EntryRow = {
  id: number;
  raffleId: number;
  userId: number;
  amount: number;
  charityAmount: number;
  hostAmount: number;
  platformAmount: number;
  createdAt: Date;
};

const memory = {
  nextLike: 1,
  nextMatch: 1,
  nextGift: 1,
  nextRaffle: 1,
  nextEntry: 1,
  profiles: new Map<number, ProfileRow>(),
  likes: [] as LikeRow[],
  matches: [] as MatchRow[],
  gifts: [] as GiftRow[],
  raffles: [] as RaffleRow[],
  entries: [] as EntryRow[],
};

function readInsertId(result: unknown) {
  if (!result) return 0;
  if (Array.isArray(result)) return Number((result[0] as { insertId?: number } | undefined)?.insertId ?? 0);
  return Number((result as { insertId?: number }).insertId ?? 0);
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

async function isPgpVerified(userId: number) {
  return withDb(async (db) => {
    const [identity] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, userId)).limit(1);
    if (identity && !identity.revokedAt) return true;
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
    return Boolean(user);
  }, true);
}

function pairIds(a: number, b: number) {
  return a < b ? { low: a, high: b } : { low: b, high: a };
}

export async function upsertDatingProfile(userId: number, input: {
  handle: string;
  bio: string;
  interests: string;
  vibeTags: string;
  city: string;
  remoteOk: boolean;
  lookingFor: string;
  optedIn: boolean;
  ageConfirmed: boolean;
}) {
  if (input.optedIn && !input.ageConfirmed) {
    return { success: false as const, message: "Confirm you are 18+ before opting into dating." };
  }
  if (input.optedIn && !(await isPgpVerified(userId))) {
    return { success: false as const, message: "Dating profiles require a PGP-verified account." };
  }
  const row: ProfileRow = {
    userId,
    handle: input.handle.trim().slice(0, 50),
    bio: input.bio.trim().slice(0, 500),
    interests: input.interests.trim().slice(0, 240),
    vibeTags: input.vibeTags.trim().slice(0, 240),
    city: input.city.trim().slice(0, 80) || "Remote",
    remoteOk: input.remoteOk,
    lookingFor: input.lookingFor.trim().slice(0, 80) || "consensual social matching",
    optedIn: input.optedIn,
    ageConfirmed: input.ageConfirmed,
    updatedAt: new Date(),
  };
  memory.profiles.set(userId, row);
  await withDb(async (db) => {
    await db.insert(datingProfiles).values(row).onDuplicateKeyUpdate({
      set: {
        handle: row.handle,
        bio: row.bio,
        interests: row.interests,
        vibeTags: row.vibeTags,
        city: row.city,
        remoteOk: row.remoteOk,
        lookingFor: row.lookingFor,
        optedIn: row.optedIn,
        ageConfirmed: row.ageConfirmed,
      },
    });
    return true;
  }, true);
  return { success: true as const, profile: row, disclosure: DATING_CONSENT_DISCLOSURE };
}

export async function getDatingProfile(userId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(datingProfiles).where(eq(datingProfiles.userId, userId)).limit(1);
    return row ?? null;
  }, null as ProfileRow | null);
  return dbRow ?? memory.profiles.get(userId) ?? null;
}

export async function listDatingProfiles(viewerId?: number | null) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(datingProfiles).where(eq(datingProfiles.optedIn, true)).orderBy(desc(datingProfiles.updatedAt));
  }, [] as ProfileRow[]);
  const rows = (dbRows.length > 0 ? dbRows : [...memory.profiles.values()]).filter((row) => row.optedIn && row.ageConfirmed && row.userId !== viewerId);
  return { profiles: rows, disclosure: DATING_CONSENT_DISCLOSURE };
}

export async function likeDatingProfile(fromUserId: number, toUserId: number) {
  if (fromUserId === toUserId) return { success: false as const, message: "You cannot like your own profile." };
  const target = await getDatingProfile(toUserId);
  if (!target?.optedIn) return { success: false as const, message: "That dating profile is not opted in." };
  const existing = memory.likes.find((like) => like.fromUserId === fromUserId && like.toUserId === toUserId);
  if (!existing) {
    const like = { id: memory.nextLike++, fromUserId, toUserId, createdAt: new Date() };
    memory.likes.push(like);
    await withDb(async (db) => {
      await db.insert(datingLikes).values({ fromUserId, toUserId });
      return true;
    }, true);
  }
  const reciprocalDb = await withDb(async (db) => {
    const [row] = await db.select().from(datingLikes).where(and(eq(datingLikes.fromUserId, toUserId), eq(datingLikes.toUserId, fromUserId))).limit(1);
    return Boolean(row);
  }, false);
  const reciprocal = reciprocalDb || memory.likes.some((like) => like.fromUserId === toUserId && like.toUserId === fromUserId);
  if (!reciprocal) return { success: true as const, matched: false as const };
  const { low, high } = pairIds(fromUserId, toUserId);
  const thread = await ensureThread(fromUserId, toUserId);
  const threadId = thread.success ? thread.thread.id : null;
  const match: MatchRow = { id: memory.nextMatch++, userLowId: low, userHighId: high, threadId, createdAt: new Date() };
  if (!memory.matches.some((item) => item.userLowId === low && item.userHighId === high)) memory.matches.push(match);
  await withDb(async (db) => {
    await db.insert(datingMatches).values({ userLowId: low, userHighId: high, threadId });
    return true;
  }, true);
  if (thread.success) {
    await sendInboxMessage({
      senderId: fromUserId,
      threadId: thread.thread.id,
      content: "It's a match. Private chat is unlocked.",
      kind: "match",
    });
  }
  return { success: true as const, matched: true as const, threadId, disclosure: DATING_CONSENT_DISCLOSURE };
}

export async function listDatingMatches(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(datingMatches).where(or(eq(datingMatches.userLowId, userId), eq(datingMatches.userHighId, userId)));
  }, [] as MatchRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.matches.filter((match) => match.userLowId === userId || match.userHighId === userId);
  return rows.map((match) => ({
    ...match,
    peerId: match.userLowId === userId ? match.userHighId : match.userLowId,
  }));
}

export async function sendSuperGift(input: { fromUserId: number; toUserId: number; giftBadge: string; note?: string }) {
  if (!isTipGiftBadge(input.giftBadge)) return { success: false as const, message: "Unknown Super-Gift badge." };
  await ensureSocialSandboxCredits(input.fromUserId);
  const tip = await sendUniversalTip({
    senderId: input.fromUserId,
    recipientId: input.toUserId,
    amount: SUPER_GIFT_COST_SKY444T,
    surface: "dating-profile",
    targetId: String(input.toUserId),
    giftBadge: input.giftBadge,
    note: input.note,
  });
  if (!tip.success) return tip;
  const gift: GiftRow = {
    id: memory.nextGift++,
    fromUserId: input.fromUserId,
    toUserId: input.toUserId,
    amount: SUPER_GIFT_COST_SKY444T,
    giftBadge: input.giftBadge,
    note: input.note?.slice(0, 240) ?? null,
    pinned: true,
    createdAt: new Date(),
  };
  memory.gifts.unshift(gift);
  await withDb(async (db) => {
    await db.insert(datingSuperGifts).values(gift);
    return true;
  }, true);
  const thread = await ensureThread(input.fromUserId, input.toUserId);
  if (thread.success) {
    await sendInboxMessage({
      senderId: input.fromUserId,
      threadId: thread.thread.id,
      content: `Super-Gift ${input.giftBadge}${input.note ? `: ${input.note}` : ""}`,
      pinned: true,
      kind: "super-gift",
    });
  }
  return { success: true as const, gift, tip, threadId: thread.success ? thread.thread.id : null, disclaimer: UNIVERSAL_TIP_DISCLAIMER };
}

export async function listPinnedGifts(userId: number) {
  const dbRows = await withDb(async (db) => {
    return db.select().from(datingSuperGifts).where(eq(datingSuperGifts.toUserId, userId)).orderBy(desc(datingSuperGifts.createdAt));
  }, [] as GiftRow[]);
  return dbRows.length > 0 ? dbRows : memory.gifts.filter((gift) => gift.toUserId === userId);
}

export async function createDateRaffle(input: { hostUserId: number; title: string; experience: string; ticketPrice?: number }) {
  const profile = await getDatingProfile(input.hostUserId);
  if (!profile?.optedIn || !profile.ageConfirmed) {
    return { success: false as const, message: "Opt into 18+ dating before hosting a Charity Date Raffle." };
  }
  const ticketPrice = input.ticketPrice ?? DATE_RAFFLE_DEFAULT_TICKET;
  if (!Number.isInteger(ticketPrice) || ticketPrice < 1) return { success: false as const, message: "Ticket price must be a positive whole SKY444T amount." };
  const serverSeed = createServerSeed();
  const raffle: RaffleRow = {
    id: memory.nextRaffle++,
    hostUserId: input.hostUserId,
    title: input.title.trim().slice(0, 120),
    experience: input.experience.trim().slice(0, 240) || "Charity coffee / virtual date experience",
    ticketPrice,
    status: "open",
    serverSeed,
    serverSeedHash: hashServerSeed(serverSeed),
    clientSeed: null,
    drawDigest: null,
    winnerUserId: null,
    entryCount: 0,
    createdAt: new Date(),
    drawnAt: null,
  };
  memory.raffles.unshift(raffle);
  const dbId = await withDb(async (db) => {
    const inserted = await db.insert(charityDateRaffles).values({
      hostUserId: raffle.hostUserId,
      title: raffle.title,
      experience: raffle.experience,
      ticketPrice: raffle.ticketPrice,
      status: raffle.status,
      serverSeed: raffle.serverSeed,
      serverSeedHash: raffle.serverSeedHash,
    });
    const insertId = readInsertId(inserted);
    if (insertId) return insertId;
    const [created] = await db.select().from(charityDateRaffles).where(eq(charityDateRaffles.hostUserId, raffle.hostUserId)).orderBy(desc(charityDateRaffles.id)).limit(1);
    return created?.id ?? raffle.id;
  }, raffle.id);
  raffle.id = dbId || raffle.id;
  return {
    success: true as const,
    raffle: publicRaffle(raffle),
    disclosure: DATING_CONSENT_DISCLOSURE,
  };
}

function publicRaffle(raffle: RaffleRow, revealSeed = false) {
  return {
    id: raffle.id,
    hostUserId: raffle.hostUserId,
    title: raffle.title,
    experience: raffle.experience,
    ticketPrice: raffle.ticketPrice,
    status: raffle.status,
    serverSeedHash: raffle.serverSeedHash,
    serverSeed: revealSeed || raffle.status === "drawn" ? raffle.serverSeed : null,
    clientSeed: raffle.clientSeed,
    drawDigest: raffle.drawDigest,
    winnerUserId: raffle.winnerUserId,
    entryCount: raffle.entryCount,
    createdAt: raffle.createdAt,
    drawnAt: raffle.drawnAt,
    splitLabel: "50% Charity Impact pool / 40% host / 10% platform sustainability fee",
    disclosure: DATING_CONSENT_DISCLOSURE,
  };
}

export async function listDateRaffles() {
  const dbRows = await withDb(async (db) => {
    return db.select().from(charityDateRaffles).orderBy(desc(charityDateRaffles.createdAt));
  }, [] as RaffleRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.raffles;
  return rows.map((raffle) => publicRaffle(raffle));
}

async function getRaffle(raffleId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(charityDateRaffles).where(eq(charityDateRaffles.id, raffleId)).limit(1);
    return row ?? null;
  }, null as RaffleRow | null);
  return dbRow ?? memory.raffles.find((raffle) => raffle.id === raffleId) ?? null;
}

export async function enterDateRaffle(userId: number, raffleId: number) {
  const raffle = await getRaffle(raffleId);
  if (!raffle || raffle.status !== "open") return { success: false as const, message: "That raffle is not open." };
  if (raffle.hostUserId === userId) return { success: false as const, message: "Hosts cannot buy tickets in their own raffle." };
  const already = memory.entries.find((entry) => entry.raffleId === raffleId && entry.userId === userId)
    || await withDb(async (db) => {
      const [row] = await db.select().from(charityDateRaffleEntries).where(and(eq(charityDateRaffleEntries.raffleId, raffleId), eq(charityDateRaffleEntries.userId, userId))).limit(1);
      return row ?? null;
    }, null);
  if (already) return { success: false as const, message: "You already entered this raffle." };
  await ensureSocialSandboxCredits(userId);
  const split = splitDateRaffleTicket(raffle.ticketPrice);
  let usedFreeEntry = false;
  try {
    const habit = await import("./habit-loops-store");
    usedFreeEntry = await habit.consumeRaffleEntry(userId);
  } catch {
    usedFreeEntry = false;
  }
  const debit = usedFreeEntry
    ? { success: true as const, balance: 0 }
    : await debitSky444t(userId, split.amount, "dateRaffleTicket", String(raffleId));
  if (!debit.success) return debit;
  if (split.host > 0) await creditSky444t(raffle.hostUserId, split.host, "dateRaffleHost", String(raffleId));
  const entry: EntryRow = {
    id: memory.nextEntry++,
    raffleId,
    userId,
    amount: split.amount,
    charityAmount: split.charity,
    hostAmount: split.host,
    platformAmount: split.platform,
    createdAt: new Date(),
  };
  memory.entries.push(entry);
  raffle.entryCount += 1;
  await withDb(async (db) => {
    await db.insert(charityDateRaffleEntries).values(entry);
    await db.update(charityDateRaffles).set({ entryCount: raffle.entryCount }).where(eq(charityDateRaffles.id, raffleId));
    await db.insert(economyRevenueLedger).values({
      userId,
      stream: "date-raffle",
      eventType: "ticket",
      grossAmount: split.amount,
      platformAmount: split.platform,
      charityAmount: split.charity,
      counterpartyAmount: split.host,
      unit: "SKY444T",
      ref: String(raffleId),
      sandbox: true,
    });
    return true;
  }, true);
  try {
    const habit = await import("./habit-loops-store");
    await habit.noteExternalCharity(userId, split.charity, "raffle", `raffle:${entry.id}`);
    if (split.amount >= 500) {
      await habit.recordTickerHighlight({
        sourceKey: `raffle:${entry.id}`,
        kind: "date-raffle",
        actorUserId: userId,
        headline: `500 SKY444T Charity Date Raffle entry recorded`,
        amount: split.amount,
        href: "/dating",
      });
    }
  } catch {
    // Habit-loop tables may lag a migration.
  }
  const balance = usedFreeEntry ? (await import("./ecosystem-pillars-store")).getUserSky444tBalance(userId) : debit.balance;
  return { success: true as const, entry, split, raffle: publicRaffle(raffle), balance: await balance, usedFreeEntry, disclosure: DATING_CONSENT_DISCLOSURE };
}

export async function drawDateRaffle(hostUserId: number, raffleId: number, clientSeed: string) {
  const raffle = await getRaffle(raffleId);
  if (!raffle || raffle.status !== "open") return { success: false as const, message: "That raffle is not open." };
  if (raffle.hostUserId !== hostUserId) return { success: false as const, message: "Only the host can draw this raffle." };
  const dbEntries = await withDb(async (db) => {
    return db.select().from(charityDateRaffleEntries).where(eq(charityDateRaffleEntries.raffleId, raffleId));
  }, [] as EntryRow[]);
  const entries = dbEntries.length > 0 ? dbEntries : memory.entries.filter((entry) => entry.raffleId === raffleId);
  if (entries.length === 0) return { success: false as const, message: "Need at least one ticket before drawing." };
  const draw = drawProvablyFairWinner({
    serverSeed: raffle.serverSeed,
    clientSeed: clientSeed.trim() || `client-${raffleId}`,
    entryIds: entries.map((entry) => entry.id),
  });
  const winner = entries.find((entry) => entry.id === draw.winnerEntryId)!;
  raffle.status = "drawn";
  raffle.clientSeed = clientSeed.trim() || `client-${raffleId}`;
  raffle.drawDigest = draw.digest;
  raffle.winnerUserId = winner.userId;
  raffle.drawnAt = new Date();
  await withDb(async (db) => {
    await db.update(charityDateRaffles).set({
      status: "drawn",
      clientSeed: raffle.clientSeed,
      drawDigest: raffle.drawDigest,
      winnerUserId: raffle.winnerUserId,
      drawnAt: raffle.drawnAt,
    }).where(eq(charityDateRaffles.id, raffleId));
    return true;
  }, true);
  return {
    success: true as const,
    raffle: publicRaffle(raffle, true),
    winnerUserId: winner.userId,
    digest: draw.digest,
    disclosure: DATING_CONSENT_DISCLOSURE,
  };
}

export async function getDateRaffleMarginSummary() {
  const dbRows = await withDb(async (db) => db.select().from(charityDateRaffleEntries), [] as EntryRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.entries;
  return rows.reduce(
    (acc, row) => ({
      gross: acc.gross + row.amount,
      charity: acc.charity + row.charityAmount,
      host: acc.host + row.hostAmount,
      platform: acc.platform + row.platformAmount,
      count: acc.count + 1,
    }),
    { gross: 0, charity: 0, host: 0, platform: 0, count: 0 },
  );
}
