import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  charityRoundUpEvents,
  communityCauseVotes,
  goodDeedBounties,
  goodDeedCompletions,
  goodDeedUpvotes,
  goodKarmaEvents,
  goodKarmaProfiles,
  mistakeJarCheers,
  mistakeJarDrops,
  mistakeJarMatches,
} from "../drizzle/schema-extended";
import {
  CHEER_KARMA,
  COMMUNITY_CAUSES,
  GOOD_DEED_COMPLETE_KARMA,
  GOOD_DEED_COMPLETE_SKY444T,
  GOOD_DEED_UPVOTE_KARMA,
  GOOD_KARMA_DISCLAIMER,
  ROUND_UP_ENABLE_KARMA,
  STARTER_GOOD_DEEDS,
  isoWeekKey,
  isCommunityCauseId,
  isMistakeJarAmount,
  isRoundUpPreference,
  karmaForCharitySpend,
  modeledImpactBundle,
  moderateConfession,
  redemptionRankFor,
  roundUpExtra,
  tallyCauseVotes,
  type CommunityCauseId,
  type RoundUpPreference,
} from "@shared/good-karma";
import { creditSandboxAmount, debitSky444t, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { ensureSocialSandboxCredits } from "./universal-tips-store";

type ProfileRow = {
  userId: number;
  karmaScore: number;
  rankId: string;
  roundUpPreference: RoundUpPreference;
  lifetimeCharitySky444t: number;
  mistakeJarDrops: number;
  goodDeedsCompleted: number;
  cheersGiven: number;
};

type DropRow = {
  id: number;
  userId: number;
  amount: number;
  causeId: string;
  confession: string | null;
  anonymous: boolean;
  karmaAwarded: number;
  cheerCount: number;
  matchCount: number;
  matchedSky444t: number;
  createdAt: Date;
  displayName: string;
};

type BountyRow = {
  id: number;
  creatorId: number | null;
  slug: string | null;
  title: string;
  summary: string;
  status: string;
  completionCount: number;
  upvoteCount: number;
  createdAt: Date;
};

type VoteRow = { weekKey: string; userId: number; causeId: string; weight: number };

const memory = {
  nextDropId: 1,
  nextBountyId: 5,
  profiles: new Map<number, ProfileRow>(),
  events: [] as Array<{ userId: number; action: string; karmaAwarded: number; sky444tAmount: number; causeId: string | null; ref: string | null; createdAt: Date }>,
  drops: [] as DropRow[],
  cheers: new Set<string>(),
  matches: new Set<string>(),
  roundUps: [] as Array<{ userId: number; surface: string; baseAmount: number; extraAmount: number; preference: string; karmaAwarded: number; ref: string | null; createdAt: Date }>,
  bounties: STARTER_GOOD_DEEDS.map((deed, index) => ({
    id: index + 1,
    creatorId: null,
    slug: deed.slug,
    title: deed.title,
    summary: deed.summary,
    status: "open",
    completionCount: 0,
    upvoteCount: 0,
    createdAt: new Date(),
  })) as BountyRow[],
  completions: new Set<string>(),
  upvotes: new Set<string>(),
  votes: [] as VoteRow[],
  rate: new Map<string, number[]>(),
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

function insertId(result: unknown): number {
  return Number((result as { insertId?: number; 0?: { insertId?: number } })?.[0]?.insertId
    ?? (result as { insertId?: number })?.insertId
    ?? 0);
}

function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const stamps = (memory.rate.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (stamps.length >= max) return false;
  stamps.push(now);
  memory.rate.set(key, stamps);
  return true;
}

function emptyProfile(userId: number): ProfileRow {
  return {
    userId,
    karmaScore: 0,
    rankId: "turning-it-around",
    roundUpPreference: "off",
    lifetimeCharitySky444t: 0,
    mistakeJarDrops: 0,
    goodDeedsCompleted: 0,
    cheersGiven: 0,
  };
}

async function displayNameFor(userId: number, anonymous: boolean) {
  if (anonymous) return "Anonymous neighbor";
  const name = await withDb(async (db) => {
    const rows = await db.select({ username: users.username, name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
    return rows[0]?.username || rows[0]?.name || `player-${userId}`;
  }, `player-${userId}`);
  return name;
}

export async function getKarmaProfile(userId: number) {
  const dbProfile = await withDb(async (db) => {
    const rows = await db.select().from(goodKarmaProfiles).where(eq(goodKarmaProfiles.userId, userId)).limit(1);
    return rows[0] ?? null;
  }, null);
  const profile = dbProfile
    ? {
        userId: dbProfile.userId,
        karmaScore: dbProfile.karmaScore,
        rankId: dbProfile.rankId,
        roundUpPreference: isRoundUpPreference(dbProfile.roundUpPreference) ? dbProfile.roundUpPreference : "off",
        lifetimeCharitySky444t: dbProfile.lifetimeCharitySky444t,
        mistakeJarDrops: dbProfile.mistakeJarDrops,
        goodDeedsCompleted: dbProfile.goodDeedsCompleted,
        cheersGiven: dbProfile.cheersGiven,
      }
    : (memory.profiles.get(userId) ?? emptyProfile(userId));
  memory.profiles.set(userId, profile);
  const progression = redemptionRankFor(profile.karmaScore);
  return {
    ...profile,
    ...progression,
    impact: modeledImpactBundle(profile.lifetimeCharitySky444t),
    disclaimer: GOOD_KARMA_DISCLAIMER,
    modeled: true as const,
  };
}

async function persistProfile(profile: ProfileRow) {
  const rank = redemptionRankFor(profile.karmaScore);
  profile.rankId = rank.rank.id;
  memory.profiles.set(profile.userId, profile);
  await withDb(async (db) => {
    await db.insert(goodKarmaProfiles).values({
      userId: profile.userId,
      karmaScore: profile.karmaScore,
      rankId: profile.rankId,
      roundUpPreference: profile.roundUpPreference,
      lifetimeCharitySky444t: profile.lifetimeCharitySky444t,
      mistakeJarDrops: profile.mistakeJarDrops,
      goodDeedsCompleted: profile.goodDeedsCompleted,
      cheersGiven: profile.cheersGiven,
    }).onDuplicateKeyUpdate({
      set: {
        karmaScore: profile.karmaScore,
        rankId: profile.rankId,
        roundUpPreference: profile.roundUpPreference,
        lifetimeCharitySky444t: profile.lifetimeCharitySky444t,
        mistakeJarDrops: profile.mistakeJarDrops,
        goodDeedsCompleted: profile.goodDeedsCompleted,
        cheersGiven: profile.cheersGiven,
      },
    });
    return true;
  }, false);
}

export async function awardKarma(input: {
  userId: number;
  action: string;
  karma: number;
  sky444tAmount?: number;
  causeId?: string | null;
  ref?: string | null;
  charitySky444t?: number;
}) {
  const profile = await getKarmaProfile(input.userId);
  const next: ProfileRow = {
    userId: profile.userId,
    karmaScore: profile.karmaScore + Math.max(0, Math.floor(input.karma)),
    rankId: profile.rankId,
    roundUpPreference: profile.roundUpPreference,
    lifetimeCharitySky444t: profile.lifetimeCharitySky444t + Math.max(0, Math.floor(input.charitySky444t ?? 0)),
    mistakeJarDrops: profile.mistakeJarDrops,
    goodDeedsCompleted: profile.goodDeedsCompleted,
    cheersGiven: profile.cheersGiven,
  };
  await persistProfile(next);
  const event = {
    userId: input.userId,
    action: input.action,
    karmaAwarded: Math.max(0, Math.floor(input.karma)),
    sky444tAmount: input.sky444tAmount ?? 0,
    causeId: input.causeId ?? null,
    ref: input.ref ?? null,
    createdAt: new Date(),
  };
  memory.events.unshift(event);
  await withDb(async (db) => {
    await db.insert(goodKarmaEvents).values(event);
    return true;
  }, false);
  return getKarmaProfile(input.userId);
}

export async function setRoundUpPreference(userId: number, preference: string) {
  if (!isRoundUpPreference(preference)) {
    return { success: false as const, message: "Round-Up preference must be off, plus10, or plus25." };
  }
  const profile = await getKarmaProfile(userId);
  const wasOff = profile.roundUpPreference === "off";
  const next: ProfileRow = {
    userId,
    karmaScore: profile.karmaScore,
    rankId: profile.rankId,
    roundUpPreference: preference,
    lifetimeCharitySky444t: profile.lifetimeCharitySky444t,
    mistakeJarDrops: profile.mistakeJarDrops,
    goodDeedsCompleted: profile.goodDeedsCompleted,
    cheersGiven: profile.cheersGiven,
  };
  await persistProfile(next);
  if (wasOff && preference !== "off") {
    await awardKarma({ userId, action: "roundUpEnabled", karma: ROUND_UP_ENABLE_KARMA, ref: preference });
  }
  return { success: true as const, profile: await getKarmaProfile(userId) };
}

export async function previewRoundUp(userId: number | null, amount: number) {
  const preference = userId ? (await getKarmaProfile(userId)).roundUpPreference : "off";
  const extra = roundUpExtra(amount, preference);
  return {
    preference,
    extra,
    total: amount + extra,
    karmaMultiplier: preference === "off" ? 1 : 2,
    disclaimer: GOOD_KARMA_DISCLAIMER,
  };
}

export async function applyRoundUpIfEnabled(userId: number, baseAmount: number, surface: string, ref?: string) {
  const profile = await getKarmaProfile(userId);
  const extra = roundUpExtra(baseAmount, profile.roundUpPreference);
  if (extra < 1) {
    return { extra: 0, karmaAwarded: 0, preference: profile.roundUpPreference };
  }
  await ensureSocialSandboxCredits(userId);
  const debit = await debitSky444t(userId, extra, "charityRoundUp", `${surface}:${ref ?? ""}`);
  if (!debit.success) {
    return { extra: 0, karmaAwarded: 0, preference: profile.roundUpPreference, skipped: debit.message };
  }
  const karmaAwarded = karmaForCharitySpend(extra, true);
  await awardKarma({
    userId,
    action: "roundUp",
    karma: karmaAwarded,
    sky444tAmount: extra,
    charitySky444t: extra,
    ref: `${surface}:${ref ?? ""}`,
  });
  const row = {
    userId,
    surface,
    baseAmount,
    extraAmount: extra,
    preference: profile.roundUpPreference,
    karmaAwarded,
    ref: ref ?? null,
    createdAt: new Date(),
  };
  memory.roundUps.unshift(row);
  await withDb(async (db) => {
    await db.insert(charityRoundUpEvents).values(row);
    return true;
  }, false);
  return { extra, karmaAwarded, preference: profile.roundUpPreference, balance: debit.balance };
}

export async function dropMistakeJar(input: {
  userId: number;
  amount: number;
  causeId: string;
  confession?: string | null;
  anonymous?: boolean;
}) {
  if (!isMistakeJarAmount(input.amount)) {
    return { success: false as const, message: "Toss 1, 5, 25, or 100 SKY444T into the Mistake Jar." };
  }
  if (!isCommunityCauseId(input.causeId)) {
    return { success: false as const, message: "Pick a community cause for this drop." };
  }
  if (!rateLimit(`drop:${input.userId}`, 12, 60 * 60 * 1000)) {
    return { success: false as const, message: "Mistake Jar is cooling down. Try another toss in a bit." };
  }
  const moderated = moderateConfession(input.confession);
  if (!moderated.ok) return { success: false as const, message: moderated.message };
  await ensureSocialSandboxCredits(input.userId);
  const debit = await debitSky444t(input.userId, input.amount, "mistakeJarDrop", input.causeId);
  if (!debit.success) return debit;
  const profile = await getKarmaProfile(input.userId);
  const karmaAwarded = karmaForCharitySpend(input.amount, profile.roundUpPreference !== "off");
  const drop: DropRow = {
    id: memory.nextDropId++,
    userId: input.userId,
    amount: input.amount,
    causeId: input.causeId,
    confession: moderated.text || null,
    anonymous: Boolean(input.anonymous),
    karmaAwarded,
    cheerCount: 0,
    matchCount: 0,
    matchedSky444t: 0,
    createdAt: new Date(),
    displayName: await displayNameFor(input.userId, Boolean(input.anonymous)),
  };
  memory.drops.unshift(drop);
  const insertedId = await withDb(async (db) => {
    const result = await db.insert(mistakeJarDrops).values({
      userId: drop.userId,
      amount: drop.amount,
      causeId: drop.causeId,
      confession: drop.confession,
      anonymous: drop.anonymous,
      karmaAwarded: drop.karmaAwarded,
    });
    return insertId(result) || drop.id;
  }, drop.id);
  drop.id = insertedId || drop.id;
  const current = await getKarmaProfile(input.userId);
  await persistProfile({
    userId: current.userId,
    karmaScore: current.karmaScore,
    rankId: current.rankId,
    roundUpPreference: current.roundUpPreference,
    lifetimeCharitySky444t: current.lifetimeCharitySky444t,
    mistakeJarDrops: current.mistakeJarDrops + 1,
    goodDeedsCompleted: current.goodDeedsCompleted,
    cheersGiven: current.cheersGiven,
  });
  const karma = await awardKarma({
    userId: input.userId,
    action: "mistakeJar",
    karma: karmaAwarded,
    sky444tAmount: input.amount,
    causeId: input.causeId,
    charitySky444t: input.amount,
    ref: String(drop.id),
  });
  const roundUp = await applyRoundUpIfEnabled(input.userId, input.amount, "mistake-jar", String(drop.id));
  return {
    success: true as const,
    drop,
    karma,
    roundUp,
    receipt: {
      amount: input.amount,
      extra: roundUp.extra,
      causeId: input.causeId,
      karmaAwarded: karmaAwarded + roundUp.karmaAwarded,
      impact: modeledImpactBundle(input.amount + roundUp.extra),
      disclaimer: GOOD_KARMA_DISCLAIMER,
    },
    balance: await getUserSky444tBalance(input.userId),
  };
}

export async function listMistakeJar(limit = 24) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(mistakeJarDrops).orderBy(desc(mistakeJarDrops.createdAt)).limit(limit);
    const mapped: DropRow[] = [];
    for (const row of rows) {
      mapped.push({
        ...row,
        confession: row.confession ?? null,
        displayName: await displayNameFor(row.userId, row.anonymous),
      });
    }
    return mapped;
  }, [] as DropRow[]);
  const drops = dbRows.length > 0 ? dbRows : memory.drops.slice(0, limit);
  const pot = drops.reduce((sum, drop) => sum + drop.amount + drop.matchedSky444t, 0);
  return { drops, potSky444t: pot, disclaimer: GOOD_KARMA_DISCLAIMER };
}

async function findDrop(dropId: number) {
  const dbDrop = await withDb(async (db) => {
    const rows = await db.select().from(mistakeJarDrops).where(eq(mistakeJarDrops.id, dropId)).limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      ...row,
      confession: row.confession ?? null,
      displayName: await displayNameFor(row.userId, row.anonymous),
    } as DropRow;
  }, null);
  return dbDrop ?? memory.drops.find((drop) => drop.id === dropId) ?? null;
}

export async function cheerMistakeJar(userId: number, dropId: number) {
  const drop = await findDrop(dropId);
  if (!drop) return { success: false as const, message: "That Mistake Jar card is gone." };
  const key = `${dropId}:${userId}`;
  if (memory.cheers.has(key)) return { success: false as const, message: "You already sent respect on this card." };
  const existing = await withDb(async (db) => {
    const rows = await db.select().from(mistakeJarCheers).where(sql`${mistakeJarCheers.dropId} = ${dropId} AND ${mistakeJarCheers.userId} = ${userId}`).limit(1);
    return rows.length > 0;
  }, false);
  if (existing) return { success: false as const, message: "You already sent respect on this card." };
  memory.cheers.add(key);
  drop.cheerCount += 1;
  await withDb(async (db) => {
    await db.insert(mistakeJarCheers).values({ dropId, userId });
    await db.update(mistakeJarDrops).set({ cheerCount: sql`${mistakeJarDrops.cheerCount} + 1` }).where(eq(mistakeJarDrops.id, dropId));
    return true;
  }, false);
  const profile = await getKarmaProfile(userId);
  await persistProfile({
    userId,
    karmaScore: profile.karmaScore,
    rankId: profile.rankId,
    roundUpPreference: profile.roundUpPreference,
    lifetimeCharitySky444t: profile.lifetimeCharitySky444t,
    mistakeJarDrops: profile.mistakeJarDrops,
    goodDeedsCompleted: profile.goodDeedsCompleted,
    cheersGiven: profile.cheersGiven + 1,
  });
  const karma = await awardKarma({ userId, action: "cheer", karma: CHEER_KARMA, ref: String(dropId) });
  return { success: true as const, drop, karma };
}

export async function matchMistakeJar(userId: number, dropId: number) {
  const drop = await findDrop(dropId);
  if (!drop) return { success: false as const, message: "That Mistake Jar card is gone." };
  if (drop.userId === userId) return { success: false as const, message: "Match someone else's jar, then cheer your own." };
  const key = `${dropId}:${userId}`;
  if (memory.matches.has(key)) return { success: false as const, message: "You already matched this jar." };
  const existing = await withDb(async (db) => {
    const rows = await db.select().from(mistakeJarMatches).where(sql`${mistakeJarMatches.dropId} = ${dropId} AND ${mistakeJarMatches.userId} = ${userId}`).limit(1);
    return rows.length > 0;
  }, false);
  if (existing) return { success: false as const, message: "You already matched this jar." };
  await ensureSocialSandboxCredits(userId);
  const debit = await debitSky444t(userId, drop.amount, "mistakeJarMatch", String(dropId));
  if (!debit.success) return debit;
  memory.matches.add(key);
  drop.matchCount += 1;
  drop.matchedSky444t += drop.amount;
  await withDb(async (db) => {
    await db.insert(mistakeJarMatches).values({ dropId, userId, amount: drop.amount });
    await db.update(mistakeJarDrops).set({
      matchCount: sql`${mistakeJarDrops.matchCount} + 1`,
      matchedSky444t: sql`${mistakeJarDrops.matchedSky444t} + ${drop.amount}`,
    }).where(eq(mistakeJarDrops.id, dropId));
    return true;
  }, false);
  const profile = await getKarmaProfile(userId);
  const karmaAwarded = karmaForCharitySpend(drop.amount, profile.roundUpPreference !== "off");
  const karma = await awardKarma({
    userId,
    action: "matchJar",
    karma: karmaAwarded,
    sky444tAmount: drop.amount,
    causeId: drop.causeId,
    charitySky444t: drop.amount,
    ref: String(dropId),
  });
  const roundUp = await applyRoundUpIfEnabled(userId, drop.amount, "mistake-jar-match", String(dropId));
  return {
    success: true as const,
    drop,
    karma,
    roundUp,
    receipt: {
      amount: drop.amount,
      extra: roundUp.extra,
      karmaAwarded: karmaAwarded + roundUp.karmaAwarded,
      impact: modeledImpactBundle(drop.amount + roundUp.extra),
      disclaimer: GOOD_KARMA_DISCLAIMER,
    },
    balance: await getUserSky444tBalance(userId),
  };
}

async function ensureStarterBounties() {
  await withDb(async (db) => {
    for (const deed of STARTER_GOOD_DEEDS) {
      await db.insert(goodDeedBounties).values({
        creatorId: null,
        slug: deed.slug,
        title: deed.title,
        summary: deed.summary,
        status: "open",
      }).onDuplicateKeyUpdate({ set: { title: deed.title } });
    }
    return true;
  }, false);
}

export async function listGoodDeeds() {
  await ensureStarterBounties();
  const dbRows = await withDb(async (db) => db.select().from(goodDeedBounties).orderBy(desc(goodDeedBounties.createdAt)).limit(40), [] as BountyRow[]);
  return dbRows.length > 0 ? dbRows : memory.bounties;
}

export async function postGoodDeed(userId: number, title: string, summary: string) {
  if (!rateLimit(`deed-post:${userId}`, 5, 24 * 60 * 60 * 1000)) {
    return { success: false as const, message: "You can post five Good Deed Bounties a day." };
  }
  const cleanTitle = moderateConfession(title);
  const cleanSummary = moderateConfession(summary);
  if (!cleanTitle.ok) return { success: false as const, message: cleanTitle.message };
  if (!cleanSummary.ok) return { success: false as const, message: cleanSummary.message };
  if (cleanTitle.text.length < 4 || cleanSummary.text.length < 8) {
    return { success: false as const, message: "Give the bounty a short title and a kinder one-line summary." };
  }
  const bounty: BountyRow = {
    id: memory.nextBountyId++,
    creatorId: userId,
    slug: null,
    title: cleanTitle.text.slice(0, 120),
    summary: cleanSummary.text.slice(0, 280),
    status: "open",
    completionCount: 0,
    upvoteCount: 0,
    createdAt: new Date(),
  };
  memory.bounties.unshift(bounty);
  const insertedId = await withDb(async (db) => {
    const result = await db.insert(goodDeedBounties).values({
      creatorId: userId,
      title: bounty.title,
      summary: bounty.summary,
      status: "open",
    });
    return insertId(result) || bounty.id;
  }, bounty.id);
  bounty.id = insertedId || bounty.id;
  return { success: true as const, bounty };
}

export async function completeGoodDeed(userId: number, bountyId: number, note?: string | null) {
  const deeds = await listGoodDeeds();
  const bounty = deeds.find((item) => item.id === bountyId) ?? memory.bounties.find((item) => item.id === bountyId);
  if (!bounty || bounty.status !== "open") return { success: false as const, message: "That bounty is not open." };
  const key = `${bountyId}:${userId}`;
  if (memory.completions.has(key)) {
    return { success: true as const, alreadyCompleted: true, bounty, message: "This good deed is already checked off." };
  }
  const existing = await withDb(async (db) => {
    const rows = await db.select().from(goodDeedCompletions).where(sql`${goodDeedCompletions.bountyId} = ${bountyId} AND ${goodDeedCompletions.userId} = ${userId}`).limit(1);
    return rows.length > 0;
  }, false);
  if (existing) {
    memory.completions.add(key);
    return { success: true as const, alreadyCompleted: true, bounty, message: "This good deed is already checked off." };
  }
  if (!rateLimit(`deed-complete:${userId}`, 20, 24 * 60 * 60 * 1000)) {
    return { success: false as const, message: "Good Deed check-offs are rate-limited for today." };
  }
  const moderated = moderateConfession(note);
  if (!moderated.ok) return { success: false as const, message: moderated.message };
  memory.completions.add(key);
  bounty.completionCount += 1;
  const credited = await creditSandboxAmount(userId, GOOD_DEED_COMPLETE_SKY444T, "goodDeedReward", String(bountyId));
  await withDb(async (db) => {
    await db.insert(goodDeedCompletions).values({
      bountyId,
      userId,
      note: moderated.text || null,
      karmaAwarded: GOOD_DEED_COMPLETE_KARMA,
      sky444tAwarded: credited.success ? GOOD_DEED_COMPLETE_SKY444T : 0,
    });
    await db.update(goodDeedBounties).set({ completionCount: sql`${goodDeedBounties.completionCount} + 1` }).where(eq(goodDeedBounties.id, bountyId));
    return true;
  }, false);
  const profile = await getKarmaProfile(userId);
  await persistProfile({
    userId,
    karmaScore: profile.karmaScore,
    rankId: profile.rankId,
    roundUpPreference: profile.roundUpPreference,
    lifetimeCharitySky444t: profile.lifetimeCharitySky444t,
    mistakeJarDrops: profile.mistakeJarDrops,
    goodDeedsCompleted: profile.goodDeedsCompleted + 1,
    cheersGiven: profile.cheersGiven,
  });
  const karma = await awardKarma({
    userId,
    action: "goodDeed",
    karma: GOOD_DEED_COMPLETE_KARMA,
    sky444tAmount: credited.success ? GOOD_DEED_COMPLETE_SKY444T : 0,
    ref: String(bountyId),
  });
  return {
    success: true as const,
    alreadyCompleted: false,
    bounty,
    karma,
    sky444tAwarded: credited.success ? GOOD_DEED_COMPLETE_SKY444T : 0,
  };
}

export async function upvoteGoodDeed(userId: number, bountyId: number) {
  const deeds = await listGoodDeeds();
  const bounty = deeds.find((item) => item.id === bountyId) ?? memory.bounties.find((item) => item.id === bountyId);
  if (!bounty) return { success: false as const, message: "Bounty not found." };
  const key = `${bountyId}:${userId}`;
  if (memory.upvotes.has(key)) return { success: false as const, message: "You already upvoted this bounty." };
  memory.upvotes.add(key);
  bounty.upvoteCount += 1;
  await withDb(async (db) => {
    await db.insert(goodDeedUpvotes).values({ bountyId, userId });
    await db.update(goodDeedBounties).set({ upvoteCount: sql`${goodDeedBounties.upvoteCount} + 1` }).where(eq(goodDeedBounties.id, bountyId));
    return true;
  }, false);
  const karma = await awardKarma({ userId, action: "goodDeedUpvote", karma: GOOD_DEED_UPVOTE_KARMA, ref: String(bountyId) });
  return { success: true as const, bounty, karma };
}

export async function weeklyCausePool() {
  const jar = await listMistakeJar(200);
  const roundUps = await withDb(async (db) => {
    const rows = await db.select({ total: sql<number>`COALESCE(SUM(${charityRoundUpEvents.extraAmount}), 0)` }).from(charityRoundUpEvents);
    return Number(rows[0]?.total ?? 0);
  }, memory.roundUps.reduce((sum, row) => sum + row.extraAmount, 0));
  return jar.potSky444t + roundUps;
}

export async function getCauseVoteBoard(userId?: number | null) {
  const weekKey = isoWeekKey();
  const dbVotes = await withDb(async (db) => {
    return db.select().from(communityCauseVotes).where(eq(communityCauseVotes.weekKey, weekKey));
  }, memory.votes.filter((vote) => vote.weekKey === weekKey));
  const votes = (dbVotes.length > 0 ? dbVotes : memory.votes.filter((vote) => vote.weekKey === weekKey)).map((vote) => ({
    causeId: vote.causeId,
    weight: vote.weight,
    userId: vote.userId,
  }));
  const poolSky444t = await weeklyCausePool();
  const mine = userId ? votes.find((vote) => vote.userId === userId) ?? null : null;
  return {
    weekKey,
    poolSky444t,
    causes: tallyCauseVotes(votes, poolSky444t),
    myVote: mine?.causeId ?? null,
    disclaimer: GOOD_KARMA_DISCLAIMER,
    modeled: true as const,
  };
}

export async function castCauseVote(userId: number, causeId: string) {
  if (!isCommunityCauseId(causeId)) return { success: false as const, message: "Pick one of the five weekly causes." };
  const weekKey = isoWeekKey();
  const profile = await getKarmaProfile(userId);
  const weight = Math.max(1, profile.karmaScore);
  const row: VoteRow = { weekKey, userId, causeId, weight };
  memory.votes = memory.votes.filter((vote) => !(vote.weekKey === weekKey && vote.userId === userId));
  memory.votes.push(row);
  await withDb(async (db) => {
    await db.insert(communityCauseVotes).values(row).onDuplicateKeyUpdate({
      set: { causeId, weight },
    });
    return true;
  }, false);
  await awardKarma({ userId, action: "causeVote", karma: 3, causeId, ref: weekKey });
  return { success: true as const, board: await getCauseVoteBoard(userId) };
}

export async function noteEligibleCharityAction(userId: number, surface: string, amount: number, ref?: string) {
  if (!Number.isInteger(amount) || amount < 1) return null;
  const profile = await getKarmaProfile(userId);
  const baseKarma = karmaForCharitySpend(Math.max(1, Math.min(amount, 25)), profile.roundUpPreference !== "off");
  await awardKarma({
    userId,
    action: surface,
    karma: baseKarma,
    sky444tAmount: amount,
    ref: ref ?? surface,
    charitySky444t: surface.includes("wager") || surface.includes("tip") ? Math.max(1, Math.floor(amount * 0.05)) : 0,
  });
  const roundUp = await applyRoundUpIfEnabled(userId, amount, surface, ref);
  return { baseKarma, ...roundUp };
}

export { COMMUNITY_CAUSES, GOOD_KARMA_DISCLAIMER };
export type { CommunityCauseId };
