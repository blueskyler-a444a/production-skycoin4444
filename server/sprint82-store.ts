import { and, desc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import {
  charityImpactEvents,
  charityImpactReceipts,
  charitySquadMembers,
  charitySquadScoreEvents,
  charitySquadWeekAwards,
  charitySquadWeekScores,
  charitySquads,
  coopMysteryChestClaims,
  coopMysteryChestDaily,
  coopMysteryChestReferrals,
  coopMysteryChests,
  microBounties,
  microBountyEscrowEvents,
} from "../drizzle/schema-extended";
import { utcDayStamp } from "@shared/gaming-fairness";
import { utcWeekStamp } from "@shared/habit-loops";
import {
  BOUNTY_MAX_REWARD,
  BOUNTY_MIN_REWARD,
  CHEST_DAILY_CLAIM_LIMIT,
  CHEST_DAILY_CREATE_LIMIT,
  CHEST_NEW_ACCOUNT_MS,
  CHEST_REQUIRED_CLAIMS,
  CHEST_REWARD_IMPACT,
  CHEST_REWARD_SKY444T,
  CHEST_TTL_MS,
  IMPACT_CATEGORIES,
  IMPACT_REGIONS,
  SPRINT82_DISCLAIMER,
  SQUAD_CROWN_TOP_N,
  SQUAD_CROWN_XP_MULTIPLIER,
  SQUAD_CROWN_XP_MULTIPLIER_BPS,
  SQUAD_MEMBER_CAP,
  SQUAD_TAG_PATTERN,
  canonicalImpactPayload,
  isBountyCategory,
  mapCauseToImpactCategory,
  mapCauseToImpactRegion,
  splitBountyEscrow,
  squadScorePoints,
  type SquadScoreSource,
} from "@shared/sprint82";
import { creditSandboxAmount, creditSky444t, debitSky444t, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { hashAbuseKey, randomCode, signImpactPayload, verifyImpactSignature } from "./sprint82-crypto";

type SquadRow = {
  id: number;
  name: string;
  tag: string;
  motto: string;
  colorAccent: string;
  inviteCode: string;
  captainUserId: number;
  createdAt: Date;
};
type MemberRow = { id: number; squadId: number; userId: number; role: string; joinedAt: Date };
type WeekScoreRow = { squadId: number; weekStamp: string; score: number };
type ScoreEventRow = { squadId: number; userId: number; weekStamp: string; source: string; sourceRef: string; points: number; createdAt: Date };
type AwardRow = { weekStamp: string; squadId: number; rank: number; score: number; crown: boolean; xpMultiplierBps: number };
type ChestRow = { id: number; code: string; creatorUserId: number; status: string; expiresAt: Date; openedAt: Date | null; createdAt: Date };
type ClaimRow = { chestId: number; userId: number; deviceHash: string; ipHash: string; createdAt: Date };
type DailyRow = { userId: number; utcDay: string; createdCount: number; claimedCount: number };
type ReferralRow = { chestCode: string; referrerUserId: number; referredUserId: number; createdAt: Date };
type BountyRow = {
  id: number;
  posterId: number;
  helperId: number | null;
  title: string;
  description: string;
  category: string;
  rewardSky444t: number;
  status: string;
  proofText: string | null;
  createdAt: Date;
  claimedAt: Date | null;
  submittedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
};
type EscrowRow = { bountyId: number; kind: string; amountSky444t: number; helperAmount: number; charityAmount: number; platformAmount: number; createdAt: Date };
type ReceiptRow = {
  id: number;
  batchId: string;
  category: string;
  regionId: string;
  regionLabel: string;
  amountSky444t: number;
  impactPoints: number;
  payloadJson: string;
  sha256: string;
  pgpSignature: string | null;
  pgpPublicKey: string | null;
  signedAt: Date;
  createdAt: Date;
};

const memory = {
  nextSquadId: 1,
  nextMemberId: 1,
  nextChestId: 1,
  nextBountyId: 1,
  nextReceiptId: 1,
  squads: [] as SquadRow[],
  members: [] as MemberRow[],
  weekScores: [] as WeekScoreRow[],
  scoreEvents: [] as ScoreEventRow[],
  awards: [] as AwardRow[],
  chests: [] as ChestRow[],
  claims: [] as ClaimRow[],
  daily: [] as DailyRow[],
  referrals: [] as ReferralRow[],
  bounties: [] as BountyRow[],
  escrow: [] as EscrowRow[],
  receipts: [] as ReceiptRow[],
  handles: new Map<number, string>(),
  createdAt: new Map<number, Date>(),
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

export function resetSprint82Memory() {
  memory.nextSquadId = 1;
  memory.nextMemberId = 1;
  memory.nextChestId = 1;
  memory.nextBountyId = 1;
  memory.nextReceiptId = 1;
  memory.squads = [];
  memory.members = [];
  memory.weekScores = [];
  memory.scoreEvents = [];
  memory.awards = [];
  memory.chests = [];
  memory.claims = [];
  memory.daily = [];
  memory.referrals = [];
  memory.bounties = [];
  memory.escrow = [];
  memory.receipts = [];
  memory.handles = new Map();
  memory.createdAt = new Map();
}

export function rememberSprint82User(userId: number, handle: string, createdAt = new Date()) {
  memory.handles.set(userId, handle);
  memory.createdAt.set(userId, createdAt);
}

async function handleFor(userId: number) {
  if (memory.handles.has(userId)) return memory.handles.get(userId)!;
  const found = await withDb(async (db) => {
    const rows = await db.select({ username: users.username, name: users.name, createdAt: users.createdAt }).from(users).where(eq(users.id, userId)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (found?.createdAt) memory.createdAt.set(userId, found.createdAt);
  const handle = found?.username || found?.name || `user-${userId}`;
  memory.handles.set(userId, handle);
  return handle;
}

async function userCreatedAt(userId: number) {
  if (memory.createdAt.has(userId)) return memory.createdAt.get(userId)!;
  await handleFor(userId);
  return memory.createdAt.get(userId) ?? new Date(0);
}

function clientIp(req: { ip?: string; headers?: Record<string, unknown> } | undefined) {
  const forwarded = req?.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) return forwarded.split(",")[0]!.trim();
  return req?.ip || "0.0.0.0";
}

async function loadSquads() {
  const dbRows = await withDb(async (db) => db.select().from(charitySquads), [] as Array<typeof charitySquads.$inferSelect>);
  const merged = dbRows.map(normalizeSquad);
  for (const row of memory.squads) {
    if (!merged.some((item) => item.id === row.id || item.inviteCode === row.inviteCode)) merged.push(row);
  }
  return merged;
}

function normalizeSquad(row: SquadRow | typeof charitySquads.$inferSelect): SquadRow {
  return {
    id: row.id,
    name: row.name,
    tag: row.tag,
    motto: row.motto,
    colorAccent: "colorAccent" in row ? row.colorAccent : (row as { color_accent?: string }).color_accent ?? "#00ff9d",
    inviteCode: "inviteCode" in row ? row.inviteCode : (row as { invite_code?: string }).invite_code ?? "",
    captainUserId: "captainUserId" in row ? row.captainUserId : (row as { captain_user_id?: number }).captain_user_id ?? 0,
    createdAt: "createdAt" in row ? row.createdAt : new Date(),
  };
}

async function loadMembers() {
  const dbRows = await withDb(async (db) => db.select().from(charitySquadMembers), [] as MemberRow[]);
  const merged = [...dbRows];
  for (const row of memory.members) {
    if (!merged.some((item) => item.userId === row.userId)) merged.push(row);
  }
  return merged;
}

async function membershipFor(userId: number) {
  const members = await loadMembers();
  return members.find((row) => row.userId === userId) ?? memory.members.find((row) => row.userId === userId) ?? null;
}

async function persistSquad(row: SquadRow) {
  memory.squads.push(row);
  await withDb(async (db) => {
    await db.insert(charitySquads).values({
      name: row.name,
      tag: row.tag,
      motto: row.motto,
      colorAccent: row.colorAccent,
      inviteCode: row.inviteCode,
      captainUserId: row.captainUserId,
    });
    const inserted = await db.select().from(charitySquads).where(eq(charitySquads.inviteCode, row.inviteCode)).limit(1);
    if (inserted[0]) row.id = inserted[0].id;
    return true;
  }, true);
}

async function persistMember(row: MemberRow) {
  memory.members.push(row);
  await withDb(async (db) => {
    await db.insert(charitySquadMembers).values({
      squadId: row.squadId,
      userId: row.userId,
      role: row.role,
    });
    return true;
  }, true);
}

export async function createSquad(input: {
  userId: number;
  name: string;
  tag: string;
  motto: string;
  colorAccent: string;
}) {
  const name = input.name.trim().slice(0, 48);
  const tag = input.tag.trim().toUpperCase();
  const motto = input.motto.trim().slice(0, 160);
  const colorAccent = /^#[0-9A-Fa-f]{6}$/.test(input.colorAccent) ? input.colorAccent : "#00ff9d";
  if (name.length < 3) return { success: false as const, message: "Squad name must be at least 3 characters." };
  if (!SQUAD_TAG_PATTERN.test(tag)) return { success: false as const, message: "Squad tag must be exactly 4 letters or digits." };
  if (await membershipFor(input.userId)) return { success: false as const, message: "Leave your current squad before creating another." };
  const squads = await loadSquads();
  if (squads.some((row) => row.tag === tag) || memory.squads.some((row) => row.tag === tag)) {
    return { success: false as const, message: "That 4-character tag is already taken." };
  }
  const row: SquadRow = {
    id: memory.nextSquadId++,
    name,
    tag,
    motto: motto || "Charity turf, weekly.",
    colorAccent,
    inviteCode: randomCode(10),
    captainUserId: input.userId,
    createdAt: new Date(),
  };
  await persistSquad(row);
  await persistMember({ id: memory.nextMemberId++, squadId: row.id, userId: input.userId, role: "captain", joinedAt: new Date() });
  await handleFor(input.userId);
  return { success: true as const, squad: await decorateSquad(row), disclaimer: SPRINT82_DISCLAIMER };
}

export async function joinSquad(input: { userId: number; inviteCode?: string; squadId?: number }) {
  if (await membershipFor(input.userId)) return { success: false as const, message: "You already belong to a squad." };
  const squads = [...await loadSquads(), ...memory.squads];
  const squad = squads.find((row) => (input.squadId && row.id === input.squadId) || (input.inviteCode && row.inviteCode === input.inviteCode.toUpperCase()));
  if (!squad) return { success: false as const, message: "Squad invite was not found." };
  const members = (await loadMembers()).filter((row) => row.squadId === squad.id);
  if (members.length >= SQUAD_MEMBER_CAP) return { success: false as const, message: "This squad already has 5 members." };
  await persistMember({ id: memory.nextMemberId++, squadId: squad.id, userId: input.userId, role: "member", joinedAt: new Date() });
  return { success: true as const, squad: await decorateSquad(squad), disclaimer: SPRINT82_DISCLAIMER };
}

export async function leaveSquad(userId: number) {
  const membership = await membershipFor(userId);
  if (!membership) return { success: false as const, message: "You are not in a squad." };
  memory.members = memory.members.filter((row) => row.userId !== userId);
  await withDb(async (db) => {
    await db.delete(charitySquadMembers).where(eq(charitySquadMembers.userId, userId));
    return true;
  }, true);
  return { success: true as const };
}

async function weekScore(squadId: number, weekStamp = utcWeekStamp()) {
  const dbScore = await withDb(async (db) => {
    const rows = await db.select().from(charitySquadWeekScores).where(and(eq(charitySquadWeekScores.squadId, squadId), eq(charitySquadWeekScores.weekStamp, weekStamp))).limit(1);
    return rows[0]?.score ?? null;
  }, null);
  if (typeof dbScore === "number") return dbScore;
  return memory.weekScores.find((row) => row.squadId === squadId && row.weekStamp === weekStamp)?.score ?? 0;
}

async function addWeekScore(squadId: number, points: number, weekStamp = utcWeekStamp()) {
  const existing = memory.weekScores.find((row) => row.squadId === squadId && row.weekStamp === weekStamp);
  if (existing) existing.score += points;
  else memory.weekScores.push({ squadId, weekStamp, score: points });
  await withDb(async (db) => {
    const rows = await db.select().from(charitySquadWeekScores).where(and(eq(charitySquadWeekScores.squadId, squadId), eq(charitySquadWeekScores.weekStamp, weekStamp))).limit(1);
    if (rows[0]) {
      await db.update(charitySquadWeekScores).set({ score: rows[0].score + points }).where(eq(charitySquadWeekScores.id, rows[0].id));
    } else {
      await db.insert(charitySquadWeekScores).values({ squadId, weekStamp, score: points });
    }
    return true;
  }, true);
}

export async function recordSquadTurfScore(input: {
  userId: number;
  source: SquadScoreSource;
  sourceRef: string;
  amount: number;
}) {
  const membership = await membershipFor(input.userId);
  if (!membership) return { success: false as const, skipped: true as const };
  const sourceRef = input.sourceRef.slice(0, 80);
  if (memory.scoreEvents.some((row) => row.source === input.source && row.sourceRef === sourceRef)) {
    return { success: true as const, duplicate: true as const };
  }
  const multiplier = await getSquadCharityXpMultiplier(input.userId);
  const points = Math.max(1, Math.round(squadScorePoints(input.source, input.amount) * multiplier));
  const weekStamp = utcWeekStamp();
  memory.scoreEvents.push({
    squadId: membership.squadId,
    userId: input.userId,
    weekStamp,
    source: input.source,
    sourceRef,
    points,
    createdAt: new Date(),
  });
  await withDb(async (db) => {
    try {
      await db.insert(charitySquadScoreEvents).values({
        squadId: membership.squadId,
        userId: input.userId,
        weekStamp,
        source: input.source,
        sourceRef,
        points,
      });
    } catch {
      return false;
    }
    return true;
  }, true);
  await addWeekScore(membership.squadId, points, weekStamp);
  await refreshSquadAwards(weekStamp);
  return { success: true as const, points, squadId: membership.squadId };
}

export async function noteSquadActivity(userId: number, source: SquadScoreSource, sourceRef: string, amount: number) {
  try {
    await recordSquadTurfScore({ userId, source, sourceRef, amount });
  } catch {
    // Squad tables may lag a migration; original flow still succeeds.
  }
}

async function refreshSquadAwards(weekStamp = utcWeekStamp()) {
  const board = await getSquadLeaderboard(weekStamp);
  memory.awards = memory.awards.filter((row) => row.weekStamp !== weekStamp);
  for (const entry of board.entries) {
    const crown = entry.rank <= SQUAD_CROWN_TOP_N && entry.score > 0;
    const award: AwardRow = {
      weekStamp,
      squadId: entry.squadId,
      rank: entry.rank,
      score: entry.score,
      crown,
      xpMultiplierBps: crown ? SQUAD_CROWN_XP_MULTIPLIER_BPS : 10000,
    };
    memory.awards.push(award);
    await withDb(async (db) => {
      await db.insert(charitySquadWeekAwards).values(award).onDuplicateKeyUpdate({
        set: { rank: award.rank, score: award.score, crown: award.crown, xpMultiplierBps: award.xpMultiplierBps },
      });
      return true;
    }, true);
  }
}

export async function getSquadCharityXpMultiplier(userId: number) {
  const membership = await membershipFor(userId);
  if (!membership) return 1;
  const weekStamp = utcWeekStamp();
  const award = memory.awards.find((row) => row.weekStamp === weekStamp && row.squadId === membership.squadId);
  if (award?.crown) return SQUAD_CROWN_XP_MULTIPLIER;
  const dbAward = await withDb(async (db) => {
    const rows = await db.select().from(charitySquadWeekAwards).where(and(eq(charitySquadWeekAwards.weekStamp, weekStamp), eq(charitySquadWeekAwards.squadId, membership.squadId))).limit(1);
    return rows[0] ?? null;
  }, null);
  return dbAward?.crown ? SQUAD_CROWN_XP_MULTIPLIER : 1;
}

async function decorateSquad(squad: SquadRow) {
  const members = (await loadMembers()).filter((row) => row.squadId === squad.id);
  const merged = members.length > 0 ? members : memory.members.filter((row) => row.squadId === squad.id);
  const weekStamp = utcWeekStamp();
  const score = await weekScore(squad.id, weekStamp);
  const award = memory.awards.find((row) => row.weekStamp === weekStamp && row.squadId === squad.id);
  return {
    ...squad,
    memberCount: merged.length,
    members: await Promise.all(merged.map(async (member) => ({
      userId: member.userId,
      role: member.role,
      handle: await handleFor(member.userId),
    }))),
    weekStamp,
    score,
    crown: Boolean(award?.crown),
    xpMultiplier: award?.crown ? SQUAD_CROWN_XP_MULTIPLIER : 1,
    invitePath: `/squads?join=${squad.inviteCode}`,
  };
}

export async function getMySquad(userId: number) {
  const membership = await membershipFor(userId);
  if (!membership) return { squad: null, disclaimer: SPRINT82_DISCLAIMER };
  const squads = await loadSquads();
  const squad = squads.find((row) => row.id === membership.squadId) ?? memory.squads.find((row) => row.id === membership.squadId);
  return { squad: squad ? await decorateSquad(squad) : null, disclaimer: SPRINT82_DISCLAIMER };
}

export async function getSquadLeaderboard(weekStamp = utcWeekStamp()) {
  const squads = await loadSquads();
  const merged = squads.length > 0 ? squads : memory.squads;
  const entries = await Promise.all(merged.map(async (squad) => ({
    squadId: squad.id,
    name: squad.name,
    tag: squad.tag,
    motto: squad.motto,
    colorAccent: squad.colorAccent,
    score: await weekScore(squad.id, weekStamp),
    memberCount: (await loadMembers()).filter((row) => row.squadId === squad.id).length,
  })));
  entries.sort((a, b) => b.score - a.score || a.squadId - b.squadId);
  return {
    weekStamp,
    entries: entries.map((entry, index) => ({
      ...entry,
      rank: index + 1,
      crown: index < SQUAD_CROWN_TOP_N && entry.score > 0,
      xpMultiplier: index < SQUAD_CROWN_TOP_N && entry.score > 0 ? SQUAD_CROWN_XP_MULTIPLIER : 1,
    })),
    disclaimer: SPRINT82_DISCLAIMER,
  };
}

export async function listSquads() {
  const board = await getSquadLeaderboard();
  return { ...board, cap: SQUAD_MEMBER_CAP };
}

function dailyRow(userId: number, utcDay = utcDayStamp()) {
  let row = memory.daily.find((item) => item.userId === userId && item.utcDay === utcDay);
  if (!row) {
    row = { userId, utcDay, createdCount: 0, claimedCount: 0 };
    memory.daily.push(row);
  }
  return row;
}

async function bumpDaily(userId: number, field: "createdCount" | "claimedCount") {
  const utcDay = utcDayStamp();
  const row = dailyRow(userId, utcDay);
  row[field] += 1;
  await withDb(async (db) => {
    const existing = await db.select().from(coopMysteryChestDaily).where(and(eq(coopMysteryChestDaily.userId, userId), eq(coopMysteryChestDaily.utcDay, utcDay))).limit(1);
    if (existing[0]) {
      await db.update(coopMysteryChestDaily).set({
        createdCount: field === "createdCount" ? existing[0].createdCount + 1 : existing[0].createdCount,
        claimedCount: field === "claimedCount" ? existing[0].claimedCount + 1 : existing[0].claimedCount,
      }).where(eq(coopMysteryChestDaily.id, existing[0].id));
    } else {
      await db.insert(coopMysteryChestDaily).values({
        userId,
        utcDay,
        createdCount: field === "createdCount" ? 1 : 0,
        claimedCount: field === "claimedCount" ? 1 : 0,
      });
    }
    return true;
  }, true);
  return row;
}

async function loadChestByCode(code: string) {
  const normalized = code.trim().toUpperCase();
  const memoryChest = memory.chests.find((row) => row.code === normalized) ?? null;
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(coopMysteryChests).where(eq(coopMysteryChests.code, normalized)).limit(1);
    return rows[0] ?? null;
  }, null);
  if (memoryChest && dbRow) {
    return {
      ...dbRow,
      status: memoryChest.status === "expired" || memoryChest.status === "opened" ? memoryChest.status : dbRow.status,
      expiresAt: memoryChest.expiresAt.getTime() < dbRow.expiresAt.getTime() ? memoryChest.expiresAt : dbRow.expiresAt,
      openedAt: memoryChest.openedAt ?? dbRow.openedAt,
    };
  }
  return dbRow ?? memoryChest;
}

async function claimsFor(chestId: number) {
  const dbRows = await withDb(async (db) => db.select().from(coopMysteryChestClaims).where(eq(coopMysteryChestClaims.chestId, chestId)), [] as ClaimRow[]);
  const merged = [...dbRows];
  for (const row of memory.claims.filter((claim) => claim.chestId === chestId)) {
    if (!merged.some((item) => item.userId === row.userId)) merged.push(row);
  }
  return merged;
}

async function decorateChest(chest: ChestRow) {
  const claims = await claimsFor(chest.id);
  const expired = chest.expiresAt.getTime() <= Date.now() && chest.status !== "opened";
  return {
    ...chest,
    expiresAt: chest.expiresAt.toISOString(),
    remainingMs: Math.max(0, chest.expiresAt.getTime() - Date.now()),
    claimCount: claims.length,
    requiredClaims: CHEST_REQUIRED_CLAIMS,
    status: chest.status === "opened" ? "opened" : expired ? "expired" : "open",
    claims: await Promise.all(claims.map(async (claim) => ({ userId: claim.userId, handle: await handleFor(claim.userId) }))),
    path: `/chests/${chest.code}`,
    disclaimer: SPRINT82_DISCLAIMER,
  };
}

export async function createMysteryChest(input: {
  userId: number;
  deviceId: string;
  ip: string;
}) {
  const daily = dailyRow(input.userId);
  if (daily.createdCount >= CHEST_DAILY_CREATE_LIMIT) {
    return { success: false as const, message: "Daily co-op chest create limit reached." };
  }
  const now = new Date();
  const chest: ChestRow = {
    id: memory.nextChestId++,
    code: randomCode(10),
    creatorUserId: input.userId,
    status: "open",
    expiresAt: new Date(now.getTime() + CHEST_TTL_MS),
    openedAt: null,
    createdAt: now,
  };
  memory.chests.push(chest);
  await withDb(async (db) => {
    await db.insert(coopMysteryChests).values({
      code: chest.code,
      creatorUserId: chest.creatorUserId,
      status: chest.status,
      expiresAt: chest.expiresAt,
    });
    const rows = await db.select().from(coopMysteryChests).where(eq(coopMysteryChests.code, chest.code)).limit(1);
    if (rows[0]) chest.id = rows[0].id;
    return true;
  }, true);
  await bumpDaily(input.userId, "createdCount");
  const claimed = await claimMysteryChest({
    userId: input.userId,
    code: chest.code,
    deviceId: input.deviceId,
    ip: input.ip,
    skipDaily: true,
  });
  if (!claimed.success) return claimed;
  return { success: true as const, chest: claimed.chest, disclaimer: SPRINT82_DISCLAIMER };
}

export async function getMysteryChest(code: string) {
  const chest = await loadChestByCode(code);
  if (!chest) return null;
  if (chest.status !== "opened" && chest.expiresAt.getTime() <= Date.now()) {
    chest.status = "expired";
    const memoryChest = memory.chests.find((row) => row.id === chest.id || row.code === chest.code);
    if (memoryChest) memoryChest.status = "expired";
    await withDb(async (db) => {
      await db.update(coopMysteryChests).set({ status: "expired" }).where(eq(coopMysteryChests.id, chest.id));
      return true;
    }, true);
  }
  return decorateChest(chest);
}

async function maybeAttributeReferral(userId: number, chest: ChestRow) {
  if (userId === chest.creatorUserId) return;
  const createdAt = await userCreatedAt(userId);
  if (Date.now() - createdAt.getTime() > CHEST_NEW_ACCOUNT_MS) return;
  if (memory.referrals.some((row) => row.referredUserId === userId)) return;
  const row: ReferralRow = {
    chestCode: chest.code,
    referrerUserId: chest.creatorUserId,
    referredUserId: userId,
    createdAt: new Date(),
  };
  memory.referrals.push(row);
  await withDb(async (db) => {
    try {
      await db.insert(coopMysteryChestReferrals).values(row);
    } catch {
      return false;
    }
    return true;
  }, true);
}

async function openChestIfReady(chest: ChestRow) {
  const claims = await claimsFor(chest.id);
  if (claims.length < CHEST_REQUIRED_CLAIMS || chest.status === "opened") return chest;
  chest.status = "opened";
  chest.openedAt = new Date();
  const memoryChest = memory.chests.find((row) => row.code === chest.code);
  if (memoryChest) {
    memoryChest.status = "opened";
    memoryChest.openedAt = chest.openedAt;
  }
  await withDb(async (db) => {
    await db.update(coopMysteryChests).set({ status: "opened", openedAt: chest.openedAt }).where(eq(coopMysteryChests.id, chest.id));
    return true;
  }, true);
  for (const claim of claims) {
    await creditSandboxAmount(claim.userId, CHEST_REWARD_SKY444T, "coopMysteryChest", `chest:${chest.code}:${claim.userId}`);
    await recordImpactReceipt({
      batchId: `chest:${chest.code}:${claim.userId}`,
      categoryHint: "community",
      source: "chest",
      amountSky444t: 0,
      impactPoints: CHEST_REWARD_IMPACT,
    });
    await noteSquadActivity(claim.userId, "chest", `chest:${chest.code}:${claim.userId}`, CHEST_REWARD_IMPACT);
  }
  return chest;
}

export async function claimMysteryChest(input: {
  userId: number;
  code: string;
  deviceId: string;
  ip: string;
  skipDaily?: boolean;
}) {
  const chest = await loadChestByCode(input.code);
  if (!chest) return { success: false as const, message: "Mystery chest link was not found." };
  if (chest.status === "opened") return { success: false as const, message: "This chest is already open.", chest: await decorateChest(chest) };
  if (chest.expiresAt.getTime() <= Date.now()) {
    chest.status = "expired";
    return { success: false as const, message: "This co-op chest link expired.", chest: await decorateChest(chest) };
  }
  if (!input.deviceId.trim()) return { success: false as const, message: "A device fingerprint is required to claim a chest." };
  const deviceHash = hashAbuseKey("device", input.deviceId);
  const ipHash = hashAbuseKey("ip", input.ip || "0.0.0.0");
  const claims = await claimsFor(chest.id);
  if (claims.some((row) => row.userId === input.userId)) {
    return { success: false as const, message: "You already claimed this chest.", chest: await decorateChest(chest) };
  }
  if (claims.some((row) => row.deviceHash === deviceHash)) {
    return { success: false as const, message: "This device already claimed the chest.", chest: await decorateChest(chest) };
  }
  if (claims.some((row) => row.ipHash === ipHash)) {
    return { success: false as const, message: "This network already claimed the chest.", chest: await decorateChest(chest) };
  }
  if (!input.skipDaily) {
    const daily = dailyRow(input.userId);
    if (daily.claimedCount >= CHEST_DAILY_CLAIM_LIMIT) {
      return { success: false as const, message: "Daily co-op chest claim limit reached." };
    }
  }
  const claim: ClaimRow = { chestId: chest.id, userId: input.userId, deviceHash, ipHash, createdAt: new Date() };
  memory.claims.push(claim);
  const inserted = await withDb(async (db) => {
    try {
      await db.insert(coopMysteryChestClaims).values(claim);
      return true;
    } catch {
      return false;
    }
  }, true);
  if (!inserted) return { success: false as const, message: "Duplicate chest claim rejected.", chest: await decorateChest(chest) };
  if (!input.skipDaily) await bumpDaily(input.userId, "claimedCount");
  await maybeAttributeReferral(input.userId, chest);
  await openChestIfReady(chest);
  return { success: true as const, chest: await decorateChest(chest), disclaimer: SPRINT82_DISCLAIMER };
}

export async function listMyChests(userId: number) {
  const dbRows = await withDb(async (db) => db.select().from(coopMysteryChests).where(eq(coopMysteryChests.creatorUserId, userId)).orderBy(desc(coopMysteryChests.createdAt)).limit(12), [] as ChestRow[]);
  const rows = dbRows.length > 0 ? dbRows : memory.chests.filter((row) => row.creatorUserId === userId);
  return Promise.all(rows.map((row) => decorateChest(row)));
}

async function persistBounty(row: BountyRow) {
  memory.bounties.unshift(row);
  await withDb(async (db) => {
    await db.insert(microBounties).values({
      posterId: row.posterId,
      helperId: row.helperId,
      title: row.title,
      description: row.description,
      category: row.category,
      rewardSky444t: row.rewardSky444t,
      status: row.status,
    });
    const inserted = await db.select().from(microBounties).where(eq(microBounties.posterId, row.posterId)).orderBy(desc(microBounties.id)).limit(1);
    if (inserted[0]) row.id = inserted[0].id;
    return true;
  }, true);
}

async function saveBounty(row: BountyRow) {
  const memoryRow = memory.bounties.find((item) => item.id === row.id);
  if (memoryRow) Object.assign(memoryRow, row);
  await withDb(async (db) => {
    await db.update(microBounties).set({
      helperId: row.helperId,
      status: row.status,
      proofText: row.proofText,
      claimedAt: row.claimedAt,
      submittedAt: row.submittedAt,
      completedAt: row.completedAt,
      cancelledAt: row.cancelledAt,
    }).where(eq(microBounties.id, row.id));
    return true;
  }, true);
}

async function loadBounty(id: number) {
  const dbRow = await withDb(async (db) => {
    const rows = await db.select().from(microBounties).where(eq(microBounties.id, id)).limit(1);
    return rows[0] ?? null;
  }, null);
  return dbRow ?? memory.bounties.find((row) => row.id === id) ?? null;
}

async function recordEscrow(event: EscrowRow) {
  memory.escrow.push(event);
  await withDb(async (db) => {
    await db.insert(microBountyEscrowEvents).values(event);
    return true;
  }, true);
}

export async function createBounty(input: {
  posterId: number;
  title: string;
  description: string;
  category: string;
  rewardSky444t: number;
}) {
  if (!isBountyCategory(input.category)) return { success: false as const, message: "Unknown bounty category." };
  if (!Number.isInteger(input.rewardSky444t) || input.rewardSky444t < BOUNTY_MIN_REWARD || input.rewardSky444t > BOUNTY_MAX_REWARD) {
    return { success: false as const, message: `Reward must be a whole SKY444T amount between ${BOUNTY_MIN_REWARD} and ${BOUNTY_MAX_REWARD}.` };
  }
  const title = input.title.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 800);
  if (title.length < 4 || description.length < 8) return { success: false as const, message: "Title and description are required." };
  const debit = await debitSky444t(input.posterId, input.rewardSky444t, "microBountyEscrow", `bounty-lock:${input.posterId}:${Date.now()}`);
  if (!debit.success) return debit;
  const row: BountyRow = {
    id: memory.nextBountyId++,
    posterId: input.posterId,
    helperId: null,
    title,
    description,
    category: input.category,
    rewardSky444t: input.rewardSky444t,
    status: "open",
    proofText: null,
    createdAt: new Date(),
    claimedAt: null,
    submittedAt: null,
    completedAt: null,
    cancelledAt: null,
  };
  await persistBounty(row);
  await recordEscrow({ bountyId: row.id, kind: "lock", amountSky444t: row.rewardSky444t, helperAmount: 0, charityAmount: 0, platformAmount: 0, createdAt: new Date() });
  return { success: true as const, bounty: row, balance: debit.balance, disclaimer: SPRINT82_DISCLAIMER };
}

export async function listBounties(category?: string) {
  const dbRows = await withDb(async (db) => db.select().from(microBounties).orderBy(desc(microBounties.createdAt)).limit(50), [] as BountyRow[]);
  const rows = (dbRows.length > 0 ? dbRows : memory.bounties).filter((row) => !category || row.category === category);
  return { bounties: rows, disclaimer: SPRINT82_DISCLAIMER };
}

export async function claimBounty(userId: number, bountyId: number) {
  const bounty = await loadBounty(bountyId);
  if (!bounty) return { success: false as const, message: "Bounty not found." };
  if (bounty.status !== "open") return { success: false as const, message: "This bounty is not open." };
  if (bounty.posterId === userId) return { success: false as const, message: "You cannot claim your own bounty." };
  bounty.helperId = userId;
  bounty.status = "claimed";
  bounty.claimedAt = new Date();
  await saveBounty(bounty);
  return { success: true as const, bounty, disclaimer: SPRINT82_DISCLAIMER };
}

export async function submitBountyProof(userId: number, bountyId: number, proofText: string) {
  const bounty = await loadBounty(bountyId);
  if (!bounty) return { success: false as const, message: "Bounty not found." };
  if (bounty.helperId !== userId) return { success: false as const, message: "Only the helper can submit proof." };
  if (bounty.status !== "claimed" && bounty.status !== "submitted") return { success: false as const, message: "This bounty is not awaiting proof." };
  const proof = proofText.trim().slice(0, 1200);
  if (proof.length < 8) return { success: false as const, message: "Proof must describe the deliverable." };
  bounty.proofText = proof;
  bounty.status = "submitted";
  bounty.submittedAt = new Date();
  await saveBounty(bounty);
  return { success: true as const, bounty, disclaimer: SPRINT82_DISCLAIMER };
}

export async function approveBounty(userId: number, bountyId: number) {
  const bounty = await loadBounty(bountyId);
  if (!bounty) return { success: false as const, message: "Bounty not found." };
  if (bounty.posterId !== userId) return { success: false as const, message: "Only the poster can approve completion." };
  if (bounty.status !== "submitted" || !bounty.helperId) return { success: false as const, message: "Wait for the helper to submit proof." };
  const split = splitBountyEscrow(bounty.rewardSky444t);
  if (split.helper > 0) await creditSky444t(bounty.helperId, split.helper, "microBountyHelper", `bounty:${bounty.id}`);
  bounty.status = "completed";
  bounty.completedAt = new Date();
  await saveBounty(bounty);
  await recordEscrow({
    bountyId: bounty.id,
    kind: "release",
    amountSky444t: bounty.rewardSky444t,
    helperAmount: split.helper,
    charityAmount: split.charity,
    platformAmount: split.platform,
    createdAt: new Date(),
  });
  if (split.charity > 0) {
    await recordImpactReceipt({
      batchId: `bounty:${bounty.id}`,
      categoryHint: bounty.category === "tutoring" ? "education" : "community",
      source: "bounty",
      amountSky444t: split.charity,
      impactPoints: split.charity,
    });
    await noteSquadActivity(bounty.helperId, "bounty", `bounty:${bounty.id}`, split.charity);
  }
  return {
    success: true as const,
    bounty,
    split,
    helperBalance: await getUserSky444tBalance(bounty.helperId),
    disclaimer: SPRINT82_DISCLAIMER,
  };
}

export async function cancelBounty(userId: number, bountyId: number) {
  const bounty = await loadBounty(bountyId);
  if (!bounty) return { success: false as const, message: "Bounty not found." };
  if (bounty.posterId !== userId) return { success: false as const, message: "Only the poster can cancel." };
  if (bounty.status === "completed" || bounty.status === "cancelled") {
    return { success: false as const, message: "This bounty can no longer be cancelled." };
  }
  if (bounty.status === "submitted") {
    return { success: false as const, message: "Approve or wait; submitted work cannot be cancelled without review." };
  }
  await creditSky444t(bounty.posterId, bounty.rewardSky444t, "microBountyRefund", `bounty-refund:${bounty.id}`);
  bounty.status = "cancelled";
  bounty.cancelledAt = new Date();
  await saveBounty(bounty);
  await recordEscrow({
    bountyId: bounty.id,
    kind: "refund",
    amountSky444t: bounty.rewardSky444t,
    helperAmount: 0,
    charityAmount: 0,
    platformAmount: 0,
    createdAt: new Date(),
  });
  return { success: true as const, bounty, balance: await getUserSky444tBalance(userId), disclaimer: SPRINT82_DISCLAIMER };
}

export async function recordImpactReceipt(input: {
  batchId: string;
  categoryHint: string;
  source: string;
  amountSky444t: number;
  impactPoints: number;
}) {
  if (memory.receipts.some((row) => row.batchId === input.batchId)) {
    return memory.receipts.find((row) => row.batchId === input.batchId)!;
  }
  const category = mapCauseToImpactCategory(input.categoryHint, input.source);
  const region = mapCauseToImpactRegion(input.categoryHint, input.source);
  const signedAt = new Date();
  const payload = canonicalImpactPayload({
    batchId: input.batchId,
    category,
    regionId: region.id,
    amountSky444t: input.amountSky444t,
    impactPoints: input.impactPoints,
    signedAt: signedAt.toISOString(),
  });
  const signed = await signImpactPayload(payload);
  const row: ReceiptRow = {
    id: memory.nextReceiptId++,
    batchId: input.batchId,
    category,
    regionId: region.id,
    regionLabel: region.label,
    amountSky444t: input.amountSky444t,
    impactPoints: input.impactPoints,
    payloadJson: payload,
    sha256: signed.sha256,
    pgpSignature: signed.signature,
    pgpPublicKey: signed.publicKey,
    signedAt,
    createdAt: signedAt,
  };
  memory.receipts.unshift(row);
  await withDb(async (db) => {
    try {
      await db.insert(charityImpactReceipts).values({
        batchId: row.batchId,
        category: row.category,
        regionId: row.regionId,
        regionLabel: row.regionLabel,
        amountSky444t: row.amountSky444t,
        impactPoints: row.impactPoints,
        payloadJson: row.payloadJson,
        sha256: row.sha256,
        pgpSignature: row.pgpSignature,
        pgpPublicKey: row.pgpPublicKey,
        signedAt: row.signedAt,
      });
    } catch {
      return false;
    }
    return true;
  }, true);
  return row;
}

async function seedReceiptsFromImpactEvents() {
  const events = await withDb(async (db) => db.select().from(charityImpactEvents).orderBy(desc(charityImpactEvents.createdAt)).limit(40), []);
  for (const event of events) {
    const batchId = `impact:${event.id}:${event.source}:${event.causeId}`.slice(0, 48);
    await recordImpactReceipt({
      batchId,
      categoryHint: event.causeId,
      source: event.source,
      amountSky444t: 0,
      impactPoints: event.points,
    });
  }
}

async function loadReceipts() {
  await seedReceiptsFromImpactEvents();
  const dbRows = await withDb(async (db) => db.select().from(charityImpactReceipts).orderBy(desc(charityImpactReceipts.signedAt)).limit(80), [] as ReceiptRow[]);
  const merged = [...memory.receipts];
  for (const row of dbRows) {
    if (!merged.some((item) => item.batchId === row.batchId)) merged.push(row);
  }
  return merged;
}

export async function getImpactMap() {
  const receipts = await loadReceipts();
  const categories = IMPACT_CATEGORIES.map((category) => ({
    ...category,
    impactPoints: receipts.filter((row) => row.category === category.id).reduce((sum, row) => sum + row.impactPoints, 0),
    amountSky444t: receipts.filter((row) => row.category === category.id).reduce((sum, row) => sum + row.amountSky444t, 0),
    receipts: receipts.filter((row) => row.category === category.id).length,
  }));
  const regions = IMPACT_REGIONS.map((region) => ({
    ...region,
    impactPoints: receipts.filter((row) => row.regionId === region.id).reduce((sum, row) => sum + row.impactPoints, 0),
    receipts: receipts.filter((row) => row.regionId === region.id).length,
  }));
  return {
    categories,
    regions,
    receipts: receipts.map((row) => ({
      id: row.id,
      batchId: row.batchId,
      category: row.category,
      regionId: row.regionId,
      regionLabel: row.regionLabel,
      amountSky444t: row.amountSky444t,
      impactPoints: row.impactPoints,
      sha256: row.sha256,
      signedAt: row.signedAt instanceof Date ? row.signedAt.toISOString() : String(row.signedAt),
      hasPgpSignature: Boolean(row.pgpSignature),
    })),
    totals: {
      impactPoints: receipts.reduce((sum, row) => sum + row.impactPoints, 0),
      amountSky444t: receipts.reduce((sum, row) => sum + row.amountSky444t, 0),
      receipts: receipts.length,
    },
    disclaimer: SPRINT82_DISCLAIMER,
  };
}

export async function getImpactReceipt(batchId: string) {
  const receipts = await loadReceipts();
  return receipts.find((row) => row.batchId === batchId) ?? null;
}

export async function verifyImpactReceipt(batchId: string) {
  const receipt = await getImpactReceipt(batchId);
  if (!receipt) return { success: false as const, message: "Receipt not found." };
  const verified = await verifyImpactSignature({
    payload: receipt.payloadJson,
    sha256: receipt.sha256,
    signature: receipt.pgpSignature,
    publicKey: receipt.pgpPublicKey,
  });
  return {
    success: verified.ok,
    batchId: receipt.batchId,
    sha256: receipt.sha256,
    signedAt: receipt.signedAt instanceof Date ? receipt.signedAt.toISOString() : String(receipt.signedAt),
    hashMatches: verified.hashMatches,
    signatureValid: verified.signatureValid,
    message: verified.message,
    payload: receipt.payloadJson,
    pgpSignature: receipt.pgpSignature,
    pgpPublicKey: receipt.pgpPublicKey,
    disclaimer: SPRINT82_DISCLAIMER,
  };
}

export async function forceExpireChestForTests(code: string) {
  const normalized = code.toUpperCase();
  const chest = memory.chests.find((row) => row.code === normalized);
  if (chest) {
    chest.expiresAt = new Date(Date.now() - 1000);
    chest.status = "expired";
  }
  await withDb(async (db) => {
    await db.update(coopMysteryChests).set({ status: "expired", expiresAt: new Date(Date.now() - 1000) }).where(eq(coopMysteryChests.code, normalized));
    return true;
  }, true);
  return Boolean(chest) || true;
}

export function requestAbuseContext(req: { ip?: string; headers?: Record<string, unknown> } | undefined, deviceId: string) {
  return { deviceId, ip: clientIp(req) };
}

export { clientIp };
