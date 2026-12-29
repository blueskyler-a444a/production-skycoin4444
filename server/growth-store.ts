import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import {
  economyRevenueLedger,
  growthCharityChampions,
  growthCommunityPool,
  growthHopeAiCredits,
  growthNotifications,
  growthProMemberships,
  growthPulseEvents,
  growthReferralPayouts,
  growthReferralProfiles,
  growthZaps,
} from "../drizzle/schema-extended";
import {
  AFFILIATE_COMMISSION_BPS,
  CHARITY_MILESTONES,
  COMMUNITY_REWARDS_POOL,
  GROWTH_DISCLAIMER,
  HOPE_AI_CREDIT_PACKS,
  PRO_MEMBER_PRICE_CENTS,
  PRO_MEMBER_PRICE_SKY444T,
  REFERRAL_BONUS_REFEREE,
  REFERRAL_BONUS_REFERRER,
  SKY444T_UTILITY_CREDIT_USD,
  affiliateCommission,
  isHopeAiCreditPack,
  isZapTargetType,
  normalizeReferralRef,
  shortFingerprint,
  splitZap,
  type AffiliateSpendKind,
  type NotificationKind,
  type QualifyingReferralAction,
  type ZapTargetType,
} from "@shared/growth";
import { sanitizePublicTickerItems } from "@shared/public-ticker";
import { SKY444T_TOKEN, isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { creditSandboxAmount, debitSky444t, getImpactSummary, getUserSky444tBalance, recordCharityImpact } from "./ecosystem-pillars-store";

type ReferralProfile = {
  userId: number;
  shortFingerprint: string;
  fingerprint: string;
  handle: string | null;
  referredByUserId: number | null;
  qualifyingAction: string | null;
  bonusPaidAt: Date | null;
};

type PayoutRow = {
  userId: number;
  kind: string;
  amount: number;
  source: string;
  ref: string;
  idempotencyKey: string;
  createdAt: Date;
};

type NotificationRow = {
  id: number;
  userId: number;
  kind: string;
  title: string;
  body: string;
  href: string | null;
  readAt: Date | null;
  createdAt: Date;
};

type PulseRow = { id: number; kind: string; handle: string; message: string; createdAt: Date };
type ZapRow = {
  id: number;
  fromUserId: number;
  toUserId: number | null;
  targetType: string;
  targetId: string;
  amount: number;
  creatorShare: number;
  charityShare: number;
  platformShare: number;
  createdAt: Date;
};
type ProRow = { userId: number; status: string; paidWith: string; handleFlair: string; expiresAt: Date | null };
type ChampionRow = { userId: number; handle: string; points: number };

const memory = {
  profiles: new Map<number, ReferralProfile>(),
  payouts: [] as PayoutRow[],
  poolRemaining: COMMUNITY_REWARDS_POOL,
  notifications: [] as NotificationRow[],
  nextNotificationId: 1,
  pulse: [] as PulseRow[],
  nextPulseId: 1,
  zaps: [] as ZapRow[],
  nextZapId: 1,
  pro: new Map<number, ProRow>(),
  hopeCredits: new Map<number, number>(),
  champions: new Map<number, ChampionRow>(),
  identities: new Map<number, { fingerprint: string; handle: string | null }>(),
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

export function rememberGrowthIdentity(userId: number, fingerprint: string, handle?: string | null) {
  memory.identities.set(userId, { fingerprint: fingerprint.replace(/\s/g, "").toUpperCase(), handle: handle ?? null });
}

async function loadIdentity(userId: number): Promise<{ fingerprint: string; handle: string | null } | null> {
  const remembered = memory.identities.get(userId);
  const dbRow = await withDb(async (db) => {
    const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, userId), isNull(pgpIdentities.revokedAt))).limit(1);
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!identity) return null;
    return {
      fingerprint: identity.fingerprint,
      handle: user?.username || user?.displayName || user?.name || remembered?.handle || null,
    };
  }, null);
  return dbRow ?? remembered ?? null;
}

async function poolRemaining(): Promise<number> {
  const dbValue = await withDb(async (db) => {
    const [row] = await db.select().from(growthCommunityPool).where(eq(growthCommunityPool.id, 1)).limit(1);
    if (!row) {
      await db.insert(growthCommunityPool).values({ id: 1, remaining: COMMUNITY_REWARDS_POOL });
      return COMMUNITY_REWARDS_POOL;
    }
    return row.remaining;
  }, Number.NaN);
  return Number.isFinite(dbValue) ? dbValue : memory.poolRemaining;
}

async function debitPool(amount: number): Promise<boolean> {
  const remaining = await poolRemaining();
  if (remaining < amount) return false;
  memory.poolRemaining = Math.max(0, memory.poolRemaining - amount);
  await withDb(async (db) => {
    await db.update(growthCommunityPool).set({ remaining: sql`${growthCommunityPool.remaining} - ${amount}` }).where(eq(growthCommunityPool.id, 1));
    return true;
  }, false);
  return true;
}

async function saveProfile(profile: ReferralProfile) {
  memory.profiles.set(profile.userId, profile);
  await withDb(async (db) => {
    await db.insert(growthReferralProfiles).values({
      userId: profile.userId,
      shortFingerprint: profile.shortFingerprint,
      fingerprint: profile.fingerprint,
      handle: profile.handle,
      referredByUserId: profile.referredByUserId,
      qualifyingAction: profile.qualifyingAction,
      bonusPaidAt: profile.bonusPaidAt,
    }).onDuplicateKeyUpdate({
      set: {
        handle: profile.handle,
        referredByUserId: profile.referredByUserId,
        qualifyingAction: profile.qualifyingAction,
        bonusPaidAt: profile.bonusPaidAt,
      },
    });
    return true;
  }, false);
}

export async function ensureReferralProfile(userId: number, fingerprint?: string | null, handle?: string | null) {
  const existing = await getReferralProfile(userId);
  if (existing) return existing;
  const identity = fingerprint
    ? { fingerprint: fingerprint.replace(/\s/g, "").toUpperCase(), handle: handle ?? null }
    : await loadIdentity(userId);
  const short = shortFingerprint(identity?.fingerprint) ?? `U${String(userId).padStart(7, "0")}`.slice(0, 8);
  const profile: ReferralProfile = {
    userId,
    shortFingerprint: short,
    fingerprint: identity?.fingerprint ?? short,
    handle: identity?.handle ?? handle ?? null,
    referredByUserId: null,
    qualifyingAction: null,
    bonusPaidAt: null,
  };
  await saveProfile(profile);
  return profile;
}

async function getReferralProfile(userId: number): Promise<ReferralProfile | null> {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(growthReferralProfiles).where(eq(growthReferralProfiles.userId, userId)).limit(1);
    if (!row) return null;
    return {
      userId: row.userId,
      shortFingerprint: row.shortFingerprint,
      fingerprint: row.fingerprint,
      handle: row.handle,
      referredByUserId: row.referredByUserId,
      qualifyingAction: row.qualifyingAction,
      bonusPaidAt: row.bonusPaidAt,
    };
  }, null);
  return dbRow ?? memory.profiles.get(userId) ?? null;
}

function profileFromRow(row: {
  userId: number;
  shortFingerprint: string;
  fingerprint: string;
  handle: string | null;
  referredByUserId: number | null;
  qualifyingAction: string | null;
  bonusPaidAt: Date | null;
}): ReferralProfile {
  return {
    userId: row.userId,
    shortFingerprint: row.shortFingerprint,
    fingerprint: row.fingerprint,
    handle: row.handle,
    referredByUserId: row.referredByUserId,
    qualifyingAction: row.qualifyingAction,
    bonusPaidAt: row.bonusPaidAt,
  };
}

async function findReferrerByRef(ref: string): Promise<ReferralProfile | null> {
  const normalized = normalizeReferralRef(ref);
  if (normalized) {
    const dbRow = await withDb(async (db) => {
      const [row] = await db.select().from(growthReferralProfiles).where(eq(growthReferralProfiles.shortFingerprint, normalized)).limit(1);
      return row ? profileFromRow(row) : null;
    }, null);
    if (dbRow) return dbRow;
    const memoryHit = [...memory.profiles.values()].find((row) => row.shortFingerprint === normalized);
    if (memoryHit) return memoryHit;
  }

  const handle = ref.trim().replace(/^@/, "").slice(0, 50);
  if (!handle) return null;
  const handleKey = handle.toLowerCase();
  const dbHandle = await withDb(async (db) => {
    const [row] = await db.select().from(growthReferralProfiles).where(sql`LOWER(${growthReferralProfiles.handle}) = ${handleKey}`).limit(1);
    return row ? profileFromRow(row) : null;
  }, null);
  if (dbHandle) return dbHandle;
  return [...memory.profiles.values()].find((row) => (row.handle ?? "").toLowerCase() === handleKey) ?? null;
}

async function payoutExists(idempotencyKey: string) {
  const dbHit = await withDb(async (db) => {
    const rows = await db.select().from(growthReferralPayouts).where(eq(growthReferralPayouts.idempotencyKey, idempotencyKey)).limit(1);
    return rows.length > 0;
  }, false);
  return dbHit || memory.payouts.some((row) => row.idempotencyKey === idempotencyKey);
}

async function recordPayout(row: PayoutRow) {
  if (await payoutExists(row.idempotencyKey)) return false;
  memory.payouts.push(row);
  await withDb(async (db) => {
    await db.insert(growthReferralPayouts).values(row);
    return true;
  }, false);
  return true;
}

async function writeEconomyLedger(input: {
  userId: number | null;
  stream: string;
  eventType: string;
  grossAmount: number;
  platformAmount: number;
  charityAmount: number;
  counterpartyAmount: number;
  ref: string;
}) {
  await withDb(async (db) => {
    await db.insert(economyRevenueLedger).values({
      userId: input.userId,
      stream: input.stream,
      eventType: input.eventType,
      grossAmount: input.grossAmount,
      platformAmount: input.platformAmount,
      charityAmount: input.charityAmount,
      counterpartyAmount: input.counterpartyAmount,
      unit: "SKY444T",
      ref: input.ref,
      sandbox: true,
    });
    return true;
  }, false);
}

export async function pushNotification(input: {
  userId: number;
  kind: NotificationKind;
  title: string;
  body: string;
  href?: string | null;
}) {
  const row: NotificationRow = {
    id: memory.nextNotificationId++,
    userId: input.userId,
    kind: input.kind,
    title: input.title.slice(0, 120),
    body: input.body.slice(0, 280),
    href: input.href ?? null,
    readAt: null,
    createdAt: new Date(),
  };
  memory.notifications.unshift(row);
  await withDb(async (db) => {
    await db.insert(growthNotifications).values({
      userId: row.userId,
      kind: row.kind,
      title: row.title,
      body: row.body,
      href: row.href,
    });
    return true;
  }, false);
  return row;
}

export async function pushPulse(kind: string, handle: string, message: string) {
  const row: PulseRow = {
    id: memory.nextPulseId++,
    kind,
    handle: handle.slice(0, 50) || "anon",
    message: message.slice(0, 240),
    createdAt: new Date(),
  };
  memory.pulse.unshift(row);
  if (memory.pulse.length > 80) memory.pulse.length = 80;
  await withDb(async (db) => {
    await db.insert(growthPulseEvents).values({ kind: row.kind, handle: row.handle, message: row.message });
    return true;
  }, false);
  return row;
}

async function addChampionPoints(userId: number, points: number, handle?: string | null) {
  if (points < 1) return;
  const current = memory.champions.get(userId) ?? { userId, handle: handle || `user-${userId}`, points: 0 };
  current.points += points;
  if (handle) current.handle = handle;
  memory.champions.set(userId, current);
  await withDb(async (db) => {
    await db.insert(growthCharityChampions).values(current).onDuplicateKeyUpdate({
      set: { points: sql`${growthCharityChampions.points} + ${points}`, handle: current.handle },
    });
    return true;
  }, false);
}

export async function attachReferralOnRegister(input: {
  userId: number;
  fingerprint: string;
  handle?: string | null;
  ref?: string | null;
}) {
  rememberGrowthIdentity(input.userId, input.fingerprint, input.handle);
  const profile = await ensureReferralProfile(input.userId, input.fingerprint, input.handle);
  const ref = typeof input.ref === "string" ? input.ref.trim() : "";
  if (!ref) return { attached: false as const, reason: "no-ref" };
  const referrer = await findReferrerByRef(ref);
  if (!referrer) return { attached: false as const, reason: "unknown-ref" };
  if (referrer.userId === input.userId) return { attached: false as const, reason: "self-referral" };
  if (referrer.fingerprint === profile.fingerprint || referrer.shortFingerprint === profile.shortFingerprint) {
    return { attached: false as const, reason: "self-referral" };
  }
  if (profile.handle && referrer.handle && profile.handle.toLowerCase() === referrer.handle.toLowerCase()) {
    return { attached: false as const, reason: "self-referral" };
  }
  if (profile.referredByUserId) return { attached: false as const, reason: "already-referred" };
  profile.referredByUserId = referrer.userId;
  await saveProfile(profile);
  await pushNotification({
    userId: referrer.userId,
    kind: "referralSignup",
    title: "New PGP referral signup",
    body: `${profile.handle || "A new operator"} registered with your referral link. Bonus pays after their first qualifying action.`,
    href: "/referrals",
  });
  await pushPulse("referral", profile.handle || "anon", "joined through a PGP referral link");
  return { attached: true as const, referrerUserId: referrer.userId };
}

export async function maybeQualifyReferral(userId: number, action: QualifyingReferralAction) {
  const profile = await getReferralProfile(userId) ?? await ensureReferralProfile(userId);
  if (!profile.referredByUserId || profile.bonusPaidAt) {
    return { paid: false as const, reason: profile.bonusPaidAt ? "already-paid" : "no-referrer" };
  }
  const referrer = await getReferralProfile(profile.referredByUserId) ?? await ensureReferralProfile(profile.referredByUserId);
  if (referrer.userId === profile.userId || referrer.fingerprint === profile.fingerprint) {
    return { paid: false as const, reason: "self-referral" };
  }
  if (!isFinancialSandboxEnabled()) {
    return { paid: false as const, reason: "financial-features-disabled" };
  }
  const totalBonus = REFERRAL_BONUS_REFERRER + REFERRAL_BONUS_REFEREE;
  if (!(await debitPool(totalBonus))) {
    return { paid: false as const, reason: "pool-exhausted" };
  }
  const referrerKey = `referral-bonus:referrer:${profile.userId}`;
  const refereeKey = `referral-bonus:referee:${profile.userId}`;
  if (await payoutExists(referrerKey) || await payoutExists(refereeKey)) {
    return { paid: false as const, reason: "already-paid" };
  }
  await creditSandboxAmount(referrer.userId, REFERRAL_BONUS_REFERRER, "referralBonus", referrerKey);
  await creditSandboxAmount(profile.userId, REFERRAL_BONUS_REFEREE, "referralBonus", refereeKey);
  await recordPayout({
    userId: referrer.userId,
    kind: "signup_bonus_referrer",
    amount: REFERRAL_BONUS_REFERRER,
    source: action,
    ref: String(profile.userId),
    idempotencyKey: referrerKey,
    createdAt: new Date(),
  });
  await recordPayout({
    userId: profile.userId,
    kind: "signup_bonus_referee",
    amount: REFERRAL_BONUS_REFEREE,
    source: action,
    ref: String(referrer.userId),
    idempotencyKey: refereeKey,
    createdAt: new Date(),
  });
  profile.qualifyingAction = action;
  profile.bonusPaidAt = new Date();
  await saveProfile(profile);
  await writeEconomyLedger({
    userId: profile.userId,
    stream: "community_rewards",
    eventType: "referral_bonus",
    grossAmount: totalBonus,
    platformAmount: 0,
    charityAmount: 0,
    counterpartyAmount: totalBonus,
    ref: action,
  });
  await pushNotification({
    userId: referrer.userId,
    kind: "referralSignup",
    title: "Referral bonus paid",
    body: `Your referral completed a ${action} and both of you received SKY444T sandbox credits from the community rewards pool.`,
    href: "/referrals",
  });
  await pushNotification({
    userId: profile.userId,
    kind: "referralSignup",
    title: "Welcome bonus paid",
    body: `Your first ${action} unlocked a SKY444T sandbox referral bonus.`,
    href: "/referrals",
  });
  return { paid: true as const, referrerAmount: REFERRAL_BONUS_REFERRER, refereeAmount: REFERRAL_BONUS_REFEREE };
}

export async function payAffiliateCommission(input: {
  spenderUserId: number;
  spendSky444t: number;
  kind: AffiliateSpendKind;
  ref: string;
  platformTake: number;
}) {
  if (!isFinancialSandboxEnabled()) return { paid: false as const, amount: 0, reason: "financial-features-disabled" };
  const profile = await getReferralProfile(input.spenderUserId);
  if (!profile?.referredByUserId) return { paid: false as const, amount: 0 };
  const commission = affiliateCommission(input.spendSky444t, input.platformTake);
  if (commission < 1) return { paid: false as const, amount: 0 };
  const key = `affiliate:${input.kind}:${input.ref}:${profile.referredByUserId}`;
  if (await payoutExists(key)) return { paid: false as const, amount: 0, alreadyPaid: true };
  const credited = await creditSandboxAmount(profile.referredByUserId, commission, "affiliateCommission", key);
  if (!credited.success) return { paid: false as const, amount: 0 };
  await recordPayout({
    userId: profile.referredByUserId,
    kind: "affiliate",
    amount: commission,
    source: input.kind,
    ref: input.ref,
    idempotencyKey: key,
    createdAt: new Date(),
  });
  await writeEconomyLedger({
    userId: input.spenderUserId,
    stream: "affiliate",
    eventType: input.kind,
    grossAmount: input.spendSky444t,
    platformAmount: Math.max(0, input.platformTake - commission),
    charityAmount: 0,
    counterpartyAmount: commission,
    ref: input.ref,
  });
  await pushNotification({
    userId: profile.referredByUserId,
    kind: "affiliatePayout",
    title: "Affiliate commission paid",
    body: `You earned ${commission} SKY444T sandbox credits from a referred ${input.kind} spend.`,
    href: "/referrals",
  });
  return { paid: true as const, amount: commission, remainingPlatform: Math.max(0, input.platformTake - commission) };
}

export async function getReferralDashboard(userId: number) {
  const identity = await loadIdentity(userId);
  const profile = await ensureReferralProfile(userId, identity?.fingerprint, identity?.handle);
  const referred = [...memory.profiles.values()].filter((row) => row.referredByUserId === userId);
  const dbReferred = await withDb(async (db) => {
    const rows = await db.select().from(growthReferralProfiles).where(eq(growthReferralProfiles.referredByUserId, userId));
    return rows.map((row) => ({
      userId: row.userId,
      handle: row.handle,
      qualifyingAction: row.qualifyingAction,
      bonusPaidAt: row.bonusPaidAt,
    }));
  }, null as Array<{ userId: number; handle: string | null; qualifyingAction: string | null; bonusPaidAt: Date | null }> | null);
  const referredRows = dbReferred ?? referred.map((row) => ({
    userId: row.userId,
    handle: row.handle,
    qualifyingAction: row.qualifyingAction,
    bonusPaidAt: row.bonusPaidAt,
  }));
  const payouts = await withDb(async (db) => {
    const rows = await db.select().from(growthReferralPayouts).where(eq(growthReferralPayouts.userId, userId)).orderBy(desc(growthReferralPayouts.createdAt)).limit(40);
    return rows.map((row) => ({ kind: row.kind, amount: row.amount, source: row.source, createdAt: row.createdAt }));
  }, memory.payouts.filter((row) => row.userId === userId).map((row) => ({ kind: row.kind, amount: row.amount, source: row.source, createdAt: row.createdAt })));
  const earned = payouts.reduce((sum, row) => sum + row.amount, 0);
  return {
    shortFingerprint: profile.shortFingerprint,
    referralPath: `/signup?ref=${profile.shortFingerprint}`,
    referredCount: referredRows.length,
    qualifiedCount: referredRows.filter((row) => row.bonusPaidAt).length,
    pendingCount: referredRows.filter((row) => !row.bonusPaidAt).length,
    earnedSky444t: earned,
    referrals: referredRows,
    payouts,
    poolRemaining: await poolRemaining(),
    poolTotal: COMMUNITY_REWARDS_POOL,
    bonuses: { referrer: REFERRAL_BONUS_REFERRER, referee: REFERRAL_BONUS_REFEREE },
    affiliateBps: AFFILIATE_COMMISSION_BPS,
    utilityCreditUsd: SKY444T_UTILITY_CREDIT_USD,
    disclaimer: GROWTH_DISCLAIMER,
    tokenDisclaimer: SKY444T_TOKEN.disclaimer,
  };
}

export async function listNotifications(userId: number, limit = 30) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(growthNotifications).where(eq(growthNotifications.userId, userId)).orderBy(desc(growthNotifications.createdAt)).limit(limit);
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      href: row.href,
      readAt: row.readAt,
      createdAt: row.createdAt,
    }));
  }, null as Array<{ id: number; kind: string; title: string; body: string; href: string | null; readAt: Date | null; createdAt: Date }> | null);
  const rows = dbRows ?? memory.notifications.filter((row) => row.userId === userId).slice(0, limit);
  return {
    unread: rows.filter((row) => !row.readAt).length,
    items: rows,
  };
}

export async function markNotificationRead(userId: number, id: number) {
  const memoryRow = memory.notifications.find((row) => row.userId === userId && row.id === id);
  if (memoryRow) memoryRow.readAt = new Date();
  await withDb(async (db) => {
    await db.update(growthNotifications).set({ readAt: new Date() }).where(and(eq(growthNotifications.userId, userId), eq(growthNotifications.id, id)));
    return true;
  }, false);
  return listNotifications(userId);
}

export async function markAllNotificationsRead(userId: number) {
  for (const row of memory.notifications) {
    if (row.userId === userId && !row.readAt) row.readAt = new Date();
  }
  await withDb(async (db) => {
    await db.update(growthNotifications).set({ readAt: new Date() }).where(and(eq(growthNotifications.userId, userId), isNull(growthNotifications.readAt)));
    return true;
  }, false);
  return listNotifications(userId);
}

export async function listGlobalPulse(limit = 16) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(growthPulseEvents).orderBy(desc(growthPulseEvents.createdAt)).limit(Math.max(limit * 3, 24));
    return rows.map((row) => ({ id: row.id, kind: row.kind, handle: row.handle, message: row.message, createdAt: row.createdAt }));
  }, [] as PulseRow[]);
  const items = sanitizePublicTickerItems(dbRows.length > 0 ? dbRows : memory.pulse.slice(0, Math.max(limit * 3, 24)), (item) => ({
    handle: item.handle,
    text: item.message,
    dedupe: `${item.handle}|${item.message}`,
  })).slice(0, limit);
  return { items, disclaimer: GROWTH_DISCLAIMER };
}

export async function sendZap(input: {
  fromUserId: number;
  toUserId?: number | null;
  targetType: string;
  targetId: string;
  amount: number;
}) {
  if (!isZapTargetType(input.targetType)) return { success: false as const, message: "Unknown zap target." };
  if (!Number.isInteger(input.amount) || input.amount < 1 || input.amount > 500) {
    return { success: false as const, message: "Zap amount must be a whole SKY444T value between 1 and 500." };
  }
  if (input.toUserId && input.toUserId === input.fromUserId) {
    return { success: false as const, message: "You cannot zap yourself." };
  }
  if (!isFinancialSandboxEnabled()) {
    return { success: false as const, message: "Zaps stay fail-closed while ENABLE_FINANCIAL_FEATURES is false. No SKY444T moved." };
  }
  const split = splitZap(input.amount);
  const debit = await debitSky444t(input.fromUserId, input.amount, "zapSend", `${input.targetType}:${input.targetId}`);
  if (!debit.success) return debit;
  if (input.toUserId && split.creator > 0) {
    await creditSandboxAmount(input.toUserId, split.creator, "zapReceive", `${input.targetType}:${input.targetId}`);
  }
  if (split.charity > 0) {
    await recordCharityImpact({
      userId: input.fromUserId,
      source: "zap",
      sourceRef: `${input.targetType}:${input.targetId}`,
      points: split.charity,
    });
    const identity = await loadIdentity(input.fromUserId);
    await addChampionPoints(input.fromUserId, split.charity, identity?.handle);
  }
  const zap: ZapRow = {
    id: memory.nextZapId++,
    fromUserId: input.fromUserId,
    toUserId: input.toUserId ?? null,
    targetType: input.targetType,
    targetId: input.targetId,
    amount: input.amount,
    creatorShare: split.creator,
    charityShare: split.charity,
    platformShare: split.platform,
    createdAt: new Date(),
  };
  memory.zaps.unshift(zap);
  await withDb(async (db) => {
    await db.insert(growthZaps).values({
      fromUserId: zap.fromUserId,
      toUserId: zap.toUserId,
      targetType: zap.targetType,
      targetId: zap.targetId,
      amount: zap.amount,
      creatorShare: zap.creatorShare,
      charityShare: zap.charityShare,
      platformShare: zap.platformShare,
    });
    return true;
  }, false);
  await writeEconomyLedger({
    userId: input.fromUserId,
    stream: "zaps",
    eventType: input.targetType,
    grossAmount: input.amount,
    platformAmount: split.platform,
    charityAmount: split.charity,
    counterpartyAmount: split.creator,
    ref: input.targetId,
  });
  const fromIdentity = await loadIdentity(input.fromUserId);
  await pushPulse("zap", fromIdentity?.handle || "anon", `zapped ${input.amount} SKY444T on ${input.targetType}`);
  if (input.toUserId) {
    await pushNotification({
      userId: input.toUserId,
      kind: "affiliatePayout",
      title: "You received a SKY444T zap",
      body: `${split.creator} SKY444T sandbox credits landed after the 90/5/5 split.`,
      href: "/activity",
    });
  }
  return {
    success: true as const,
    split,
    balance: await getUserSky444tBalance(input.fromUserId),
    disclaimer: GROWTH_DISCLAIMER,
  };
}

export async function listZapsForTarget(targetType: ZapTargetType, targetId: string) {
  const dbRows = await withDb(async (db) => {
    const rows = await db.select().from(growthZaps).where(and(eq(growthZaps.targetType, targetType), eq(growthZaps.targetId, targetId)));
    return rows;
  }, [] as Array<typeof growthZaps.$inferSelect>);
  const rows = dbRows.length > 0 ? dbRows : memory.zaps.filter((row) => row.targetType === targetType && row.targetId === targetId);
  return {
    count: rows.length,
    total: rows.reduce((sum, row) => sum + row.amount, 0),
  };
}

export async function isProMember(userId: number) {
  const dbRow = await withDb(async (db) => {
    const [row] = await db.select().from(growthProMemberships).where(eq(growthProMemberships.userId, userId)).limit(1);
    return row ?? null;
  }, null);
  const row = dbRow ?? memory.pro.get(userId) ?? null;
  if (!row || row.status !== "active") return false;
  if (row.expiresAt && row.expiresAt.getTime() < Date.now()) return false;
  return true;
}

export async function getProStatus(userId?: number | null) {
  const active = userId ? await isProMember(userId) : false;
  const membership = userId ? (memory.pro.get(userId) ?? null) : null;
  return {
    active,
    handleFlair: active ? (membership?.handleFlair ?? "PRO") : null,
    priceSky444t: PRO_MEMBER_PRICE_SKY444T,
    priceCents: PRO_MEMBER_PRICE_CENTS,
    utilityCreditUsd: SKY444T_UTILITY_CREDIT_USD,
    stripeReady: Boolean(process.env.STRIPE_SECRET_KEY),
    financialSandboxEnabled: isFinancialSandboxEnabled(),
    perks: [
      "Verified Pro badge",
      "Custom handle flair",
      "Priority /boards highlighting",
      "Bonus daily streak shield",
    ],
    disclaimer: GROWTH_DISCLAIMER,
  };
}

async function activatePro(userId: number, paidWith: string, handleFlair = "PRO") {
  const row: ProRow = {
    userId,
    status: "active",
    paidWith,
    handleFlair: handleFlair.slice(0, 32) || "PRO",
    expiresAt: new Date(Date.now() + 30 * 86_400_000),
  };
  memory.pro.set(userId, row);
  await withDb(async (db) => {
    await db.insert(growthProMemberships).values(row).onDuplicateKeyUpdate({
      set: { status: "active", paidWith, handleFlair: row.handleFlair, expiresAt: row.expiresAt },
    });
    return true;
  }, false);
  return getProStatus(userId);
}

export async function unlockProWithSky444t(userId: number, handleFlair?: string) {
  if (await isProMember(userId)) return { success: true as const, alreadyActive: true, ...(await getProStatus(userId)) };
  const debit = await debitSky444t(userId, PRO_MEMBER_PRICE_SKY444T, "proMembership", "sky444t");
  if (!debit.success) return debit;
  await writeEconomyLedger({
    userId,
    stream: "pro_membership",
    eventType: "sky444t",
    grossAmount: PRO_MEMBER_PRICE_SKY444T,
    platformAmount: PRO_MEMBER_PRICE_SKY444T,
    charityAmount: 0,
    counterpartyAmount: 0,
    ref: "pro",
  });
  return { success: true as const, alreadyActive: false, ...(await activatePro(userId, "sky444t", handleFlair)) };
}

export async function createProStripeCheckout(userId: number, origin?: string) {
  if (!process.env.STRIPE_SECRET_KEY) {
    if (!isFinancialSandboxEnabled()) {
      return { success: false as const, message: "Stripe test checkout stays fail-closed while ENABLE_FINANCIAL_FEATURES is false and no Stripe test key is configured." };
    }
    return {
      success: true as const,
      checkoutMode: "stripe-test-sandbox" as const,
      url: `${origin || ""}/activity?pro=stripe-test`,
      message: "Stripe keys are unset. Confirm the labeled sandbox test checkout to unlock Pro without a live charge.",
    };
  }
  const Stripe = (await import("stripe")).default;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-05-27.dahlia" as any });
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    success_url: `${origin || "http://localhost:3000"}/activity?pro=success`,
    cancel_url: `${origin || "http://localhost:3000"}/activity?pro=cancel`,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: PRO_MEMBER_PRICE_CENTS,
        product_data: { name: "SKYCOIN4444 Pro Member (sandbox test checkout)" },
      },
    }],
    metadata: { userId: String(userId), kind: "pro_membership", sandbox: "true" },
  });
  return {
    success: true as const,
    checkoutMode: "stripe" as const,
    sessionId: session.id,
    url: session.url,
    message: "Stripe sandbox checkout session created. No live production charge is implied.",
  };
}

export async function confirmProStripeTest(userId: number) {
  if (!isFinancialSandboxEnabled() && !process.env.STRIPE_SECRET_KEY) {
    return { success: false as const, message: "Stripe test confirmation stays fail-closed while financial features are disabled." };
  }
  return { success: true as const, ...(await activatePro(userId, "stripe-test")) };
}

export async function setProFlair(userId: number, handleFlair: string) {
  if (!(await isProMember(userId))) return { success: false as const, message: "Pro membership is required to set handle flair." };
  const current = memory.pro.get(userId);
  const flair = handleFlair.replace(/[^\w\- ]/g, "").slice(0, 32) || "PRO";
  if (current) current.handleFlair = flair;
  await withDb(async (db) => {
    await db.update(growthProMemberships).set({ handleFlair: flair }).where(eq(growthProMemberships.userId, userId));
    return true;
  }, false);
  return { success: true as const, handleFlair: flair };
}

export async function buyHopeAiCredits(userId: number, packId: string) {
  if (!isHopeAiCreditPack(packId)) return { success: false as const, message: "Unknown HOPE AI credit pack." };
  const pack = HOPE_AI_CREDIT_PACKS.find((item) => item.id === packId)!;
  const debit = await debitSky444t(userId, pack.sky444t, "hopeAiCredits", pack.id);
  if (!debit.success) return debit;
  const next = (memory.hopeCredits.get(userId) ?? 0) + pack.credits;
  memory.hopeCredits.set(userId, next);
  await withDb(async (db) => {
    await db.insert(growthHopeAiCredits).values({ userId, credits: next }).onDuplicateKeyUpdate({
      set: { credits: sql`${growthHopeAiCredits.credits} + ${pack.credits}` },
    });
    return true;
  }, false);
  const platformTake = Math.max(1, Math.floor(pack.sky444t * 0.8));
  await payAffiliateCommission({
    spenderUserId: userId,
    spendSky444t: pack.sky444t,
    kind: "hopeAiCredits",
    ref: `${pack.id}:${userId}:${Date.now()}`,
    platformTake,
  });
  await writeEconomyLedger({
    userId,
    stream: "hope_ai",
    eventType: pack.id,
    grossAmount: pack.sky444t,
    platformAmount: platformTake,
    charityAmount: 0,
    counterpartyAmount: 0,
    ref: pack.id,
  });
  return { success: true as const, credits: next, pack, disclaimer: GROWTH_DISCLAIMER };
}

export async function getHopeAiCredits(userId: number) {
  const dbValue = await withDb(async (db) => {
    const [row] = await db.select().from(growthHopeAiCredits).where(eq(growthHopeAiCredits.userId, userId)).limit(1);
    return row?.credits ?? 0;
  }, memory.hopeCredits.get(userId) ?? 0);
  return { credits: dbValue, packs: HOPE_AI_CREDIT_PACKS, disclaimer: GROWTH_DISCLAIMER };
}

export async function noteCharityContribution(userId: number | null, points: number, source: string) {
  if (!userId || points < 1) return;
  const identity = await loadIdentity(userId);
  await addChampionPoints(userId, points, identity?.handle);
  if (source === "wager" || source === "shop" || source === "zap" || source === "tip") {
    await pushPulse(source === "wager" ? "wager" : source, identity?.handle || "anon", `added ${points} charity impact points via ${source}`);
  }
}

export async function getCharityMilestones() {
  const impact = await getImpactSummary();
  const total = impact.totalPoints ?? 0;
  const championsDb = await withDb(async (db) => {
    const rows = await db.select().from(growthCharityChampions).orderBy(desc(growthCharityChampions.points)).limit(12);
    return rows.map((row) => ({ userId: row.userId, handle: row.handle, points: row.points }));
  }, [] as ChampionRow[]);
  const champions = (championsDb.length > 0 ? championsDb : [...memory.champions.values()].sort((a, b) => b.points - a.points).slice(0, 12))
    .map((row, index) => ({ rank: index + 1, handle: row.handle, points: row.points }));
  return {
    totalPoints: total,
    milestones: CHARITY_MILESTONES.map((milestone) => ({
      ...milestone,
      progress: Math.min(100, Math.round((total / milestone.target) * 100)),
      reached: total >= milestone.target,
    })),
    champions,
    disclaimer: GROWTH_DISCLAIMER,
  };
}

export async function decorateBoardPosts<T extends { authorUserId?: number | null }>(posts: T[]) {
  const decorated = [];
  for (const post of posts) {
    const pro = post.authorUserId ? await isProMember(post.authorUserId) : false;
    const membership = post.authorUserId ? memory.pro.get(post.authorUserId) : null;
    decorated.push({
      ...post,
      proMember: pro,
      handleFlair: pro ? (membership?.handleFlair ?? "PRO") : null,
    });
  }
  return decorated;
}

export async function maybeStreakAtRisk(userId: number, lastActiveDay: string | null, today: string) {
  if (!lastActiveDay || lastActiveDay === today) return;
  await pushNotification({
    userId,
    kind: "streakAtRisk",
    title: "Streak at risk",
    body: "Your daily ecosystem streak will reset unless you check in today. Pro members keep a one-day shield.",
    href: "/dashboard",
  });
}

export async function notifyDeadDrop(recipientUserId: number) {
  await pushNotification({
    userId: recipientUserId,
    kind: "deadDrop",
    title: "Dead-drop received",
    body: "A PGP dead-drop arrived in your inbox. Ciphertext stays encrypted until you open it.",
    href: "/dead-drop",
  });
}

export async function notifyBoardQuotes(input: {
  quotedPostIds: number[];
  authorUserId: number | null;
  threadId: number;
  slug?: string;
}) {
  if (input.quotedPostIds.length === 0) return;
  const { getThread } = await import("./imageboards-store");
  const thread = await getThread(input.threadId);
  if (!thread) return;
  for (const quotedId of input.quotedPostIds) {
    const quoted = thread.posts.find((post) => post.id === quotedId);
    if (!quoted?.authorUserId || quoted.authorUserId === input.authorUserId) continue;
    await pushNotification({
      userId: quoted.authorUserId,
      kind: "boardQuote",
      title: "Your board post was quoted",
      body: `A reply linked >>${quotedId} on /boards.`,
      href: `/boards/${thread.board?.slug ?? "general"}/${input.threadId}`,
    });
  }
  await pushPulse("board", "anon", `new quote-reply on /boards thread ${input.threadId}`);
}

export async function notifyWagerWin(userId: number, game: string, payout: number) {
  await pushNotification({
    userId,
    kind: "wagerWin",
    title: "Charity Wager win",
    body: `Your sandbox ${game} round paid ${payout} SKY444T test credits.`,
    href: "/gaming-for-charity",
  });
  const identity = await loadIdentity(userId);
  await pushPulse("wager", identity?.handle || "anon", `won a sandbox ${game} Charity Wager`);
}

export async function notifyShopOrder(userId: number, totalSky444t: number) {
  await pushNotification({
    userId,
    kind: "shopOrder",
    title: "Super Shop order recorded",
    body: `Sandbox checkout recorded ${totalSky444t} SKY444T. Status: sandbox_recorded.`,
    href: "/marketplace",
  });
}

export async function safeGrowthHook(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch {
    // Growth tables may be unavailable before migration; core flows stay up.
  }
}
