import { createHash } from "node:crypto";
import { and, desc, eq, isNull, like, or, sql } from "drizzle-orm";
import { getDb } from "./db";
import {
  adminAuditLog,
  imageboardThreadFlags,
  imageboardThreads,
  moderationTransparencyLog,
  pgpAntiPhishingPhrases,
  pgpDeadDrops,
  pgpIdentities,
  platformRuntimeSettings,
  sandboxDisputes,
  superShopModeration,
  userAccountControls,
  users,
} from "../drizzle/schema";
import { superShopProducts } from "../drizzle/schema-extended";
import { setRuntimeFinancialFeaturesPaused } from "@shared/sky444t-treasury";

export type RuntimeSettings = {
  maintenanceBanner: boolean;
  maintenanceMessage: string;
  announcementMessage: string;
  boardsReadOnly: boolean;
  siteReadOnly: boolean;
  faucetPaused: boolean;
  wagerPaused: boolean;
  registrationOpen: boolean;
  financialFeaturesPaused: boolean;
  dailyRewardCap: number;
};

export const DEFAULT_RUNTIME_SETTINGS: RuntimeSettings = {
  maintenanceBanner: false,
  maintenanceMessage: "Scheduled maintenance is in progress. Public pages remain readable.",
  announcementMessage: "",
  boardsReadOnly: false,
  siteReadOnly: false,
  faucetPaused: false,
  wagerPaused: false,
  registrationOpen: true,
  financialFeaturesPaused: false,
  dailyRewardCap: 250,
};

type DeadDropRow = {
  id: number;
  senderUserId: number;
  recipientUserId: number;
  recipientFingerprint: string;
  ciphertext: string;
  ttlSeconds: number | null;
  burnAfterReading: boolean;
  readAt: Date | null;
  burnedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
};

type ModlogRow = {
  id: number;
  action: string;
  targetType: string;
  targetId: string;
  reasonCode: string;
  reason: string;
  actorUserId: number | null;
  prevHash: string;
  entryHash: string;
  createdAt: Date;
};

type AuditRow = {
  id: number;
  actorUserId: number;
  action: string;
  details: Record<string, unknown> | null;
  createdAt: Date;
};

type DisputeRow = {
  id: number;
  orderId: number | null;
  openedByUserId: number | null;
  sku: string | null;
  status: string;
  summary: string;
  resolution: string | null;
  resolvedBy: number | null;
  createdAt: Date;
  resolvedAt: Date | null;
};

const memory = {
  phrases: new Map<number, string>(),
  drops: [] as DeadDropRow[],
  nextDrop: 1,
  modlog: [] as ModlogRow[],
  nextMod: 1,
  settings: { ...DEFAULT_RUNTIME_SETTINGS },
  audit: [] as AuditRow[],
  nextAudit: 1,
  controls: new Map<number, { suspendedAt: Date | null; sessionsRevokedAt: Date | null }>(),
  threadFlags: new Map<number, { pinned: boolean; locked: boolean }>(),
  shopFlags: new Map<string, { vendorFingerprint: string; verified: boolean; flagged: boolean; note: string | null }>(),
  disputes: [] as DisputeRow[],
  nextDispute: 1,
};

function insertId(result: unknown): number {
  return Number((result as { [key: string]: unknown })?.[0] && (result as any)?.[0]?.insertId
    ? (result as any)[0].insertId
    : (result as any)?.insertId ?? 0);
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>): Promise<T | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    return await fn(db);
  } catch {
    return null;
  }
}

function parseBool(value: string | undefined, fallback: boolean) {
  if (value == null) return fallback;
  return value === "true" || value === "1";
}

function hashEntry(prevHash: string, payload: string) {
  return createHash("sha256").update(`${prevHash}|${payload}`).digest("hex");
}

export function resetTrustMemory() {
  memory.phrases.clear();
  memory.drops = [];
  memory.nextDrop = 1;
  memory.modlog = [];
  memory.nextMod = 1;
  memory.settings = { ...DEFAULT_RUNTIME_SETTINGS };
  setRuntimeFinancialFeaturesPaused(false);
  memory.audit = [];
  memory.nextAudit = 1;
  memory.controls.clear();
  memory.threadFlags.clear();
  memory.shopFlags.clear();
  memory.disputes = [];
  memory.nextDispute = 1;
}

export async function getAntiPhishingPhrase(userId: number): Promise<string | null> {
  const dbResult = await withDb(async db => {
    const [row] = await db.select().from(pgpAntiPhishingPhrases).where(eq(pgpAntiPhishingPhrases.userId, userId)).limit(1);
    return row?.phrase ?? null;
  });
  if (dbResult !== null) return dbResult;
  return memory.phrases.get(userId) ?? null;
}

export async function setAntiPhishingPhrase(userId: number, phrase: string) {
  const cleaned = phrase.trim().slice(0, 80);
  if (cleaned.length < 3) throw new Error("Anti-phishing phrase must be 3-80 characters.");
  await withDb(async db => {
    await db.insert(pgpAntiPhishingPhrases).values({ userId, phrase: cleaned }).onDuplicateKeyUpdate({
      set: { phrase: cleaned },
    });
    return true;
  });
  memory.phrases.set(userId, cleaned);
  return { phrase: cleaned };
}

export async function getRuntimeSettings(): Promise<RuntimeSettings> {
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(platformRuntimeSettings);
    const map = new Map(rows.map(row => [row.settingKey, row.settingValue]));
    return {
      maintenanceBanner: parseBool(map.get("maintenanceBanner"), DEFAULT_RUNTIME_SETTINGS.maintenanceBanner),
      maintenanceMessage: map.get("maintenanceMessage") || DEFAULT_RUNTIME_SETTINGS.maintenanceMessage,
      announcementMessage: map.get("announcementMessage") ?? DEFAULT_RUNTIME_SETTINGS.announcementMessage,
      boardsReadOnly: parseBool(map.get("boardsReadOnly"), DEFAULT_RUNTIME_SETTINGS.boardsReadOnly),
      siteReadOnly: parseBool(map.get("siteReadOnly"), DEFAULT_RUNTIME_SETTINGS.siteReadOnly),
      faucetPaused: parseBool(map.get("faucetPaused"), DEFAULT_RUNTIME_SETTINGS.faucetPaused),
      wagerPaused: parseBool(map.get("wagerPaused"), DEFAULT_RUNTIME_SETTINGS.wagerPaused),
      registrationOpen: parseBool(map.get("registrationOpen"), DEFAULT_RUNTIME_SETTINGS.registrationOpen),
      financialFeaturesPaused: parseBool(map.get("financialFeaturesPaused"), DEFAULT_RUNTIME_SETTINGS.financialFeaturesPaused),
      dailyRewardCap: Number(map.get("dailyRewardCap") || DEFAULT_RUNTIME_SETTINGS.dailyRewardCap),
    } satisfies RuntimeSettings;
  });
  const settings = dbResult ?? { ...memory.settings };
  setRuntimeFinancialFeaturesPaused(settings.financialFeaturesPaused);
  return settings;
}

export async function updateRuntimeSettings(patch: Partial<RuntimeSettings>, actorUserId: number) {
  const current = await getRuntimeSettings();
  const next: RuntimeSettings = {
    ...current,
    ...patch,
    maintenanceMessage: String(patch.maintenanceMessage ?? current.maintenanceMessage).slice(0, 240),
    announcementMessage: String(patch.announcementMessage ?? current.announcementMessage).slice(0, 240),
    dailyRewardCap: Math.max(0, Math.min(10_000, Number(patch.dailyRewardCap ?? current.dailyRewardCap))),
  };
  const entries: Array<[keyof RuntimeSettings, string]> = [
    ["maintenanceBanner", String(next.maintenanceBanner)],
    ["maintenanceMessage", next.maintenanceMessage.slice(0, 240)],
    ["announcementMessage", next.announcementMessage.slice(0, 240)],
    ["boardsReadOnly", String(next.boardsReadOnly)],
    ["siteReadOnly", String(next.siteReadOnly)],
    ["faucetPaused", String(next.faucetPaused)],
    ["wagerPaused", String(next.wagerPaused)],
    ["registrationOpen", String(next.registrationOpen)],
    ["financialFeaturesPaused", String(next.financialFeaturesPaused)],
    ["dailyRewardCap", String(next.dailyRewardCap)],
  ];
  await withDb(async db => {
    for (const [settingKey, settingValue] of entries) {
      await db.insert(platformRuntimeSettings).values({
        settingKey,
        settingValue,
        updatedBy: actorUserId,
      }).onDuplicateKeyUpdate({ set: { settingValue, updatedBy: actorUserId } });
    }
    return true;
  });
  memory.settings = next;
  setRuntimeFinancialFeaturesPaused(next.financialFeaturesPaused);
  await writeAdminAudit(actorUserId, "runtime.update", next);
  return next;
}

export async function appendModlog(entry: {
  action: string;
  targetType: string;
  targetId: string;
  reasonCode: string;
  reason: string;
  actorUserId?: number | null;
}) {
  const createdAt = new Date();
  const last = await listModlog(1);
  const prevHash = last[0]?.entryHash ?? "0".repeat(64);
  const payload = [entry.action, entry.targetType, entry.targetId, entry.reasonCode, entry.reason, createdAt.toISOString()].join("|");
  const entryHash = hashEntry(prevHash, payload);
  const dbResult = await withDb(async db => {
    const inserted = await db.insert(moderationTransparencyLog).values({
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      reasonCode: entry.reasonCode,
      reason: entry.reason.slice(0, 240),
      actorUserId: entry.actorUserId ?? null,
      prevHash,
      entryHash,
      createdAt,
    });
    return insertId(inserted);
  });
  const row: ModlogRow = {
    id: dbResult || memory.nextMod++,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    reasonCode: entry.reasonCode,
    reason: entry.reason.slice(0, 240),
    actorUserId: entry.actorUserId ?? null,
    prevHash,
    entryHash,
    createdAt,
  };
  memory.modlog.unshift(row);
  return row;
}

export async function listModlog(limit = 50): Promise<ModlogRow[]> {
  const dbResult = await withDb(async db => {
    return db.select().from(moderationTransparencyLog).orderBy(desc(moderationTransparencyLog.id)).limit(limit);
  });
  if (dbResult) return dbResult;
  return memory.modlog.slice(0, limit);
}

export async function writeAdminAudit(actorUserId: number, action: string, details?: Record<string, unknown> | RuntimeSettings) {
  const createdAt = new Date();
  const payload = details ? { ...details } as Record<string, unknown> : null;
  await withDb(async db => {
    await db.insert(adminAuditLog).values({ actorUserId, action, details: payload, createdAt });
    return true;
  });
  memory.audit.unshift({
    id: memory.nextAudit++,
    actorUserId,
    action,
    details: payload,
    createdAt,
  });
}

export async function listAdminAudit(limit = 50) {
  const dbResult = await withDb(async db => db.select().from(adminAuditLog).orderBy(desc(adminAuditLog.id)).limit(limit));
  if (dbResult) return dbResult;
  return memory.audit.slice(0, limit);
}

export async function getAccountControls(userId: number) {
  const dbResult = await withDb(async db => {
    const [row] = await db.select().from(userAccountControls).where(eq(userAccountControls.userId, userId)).limit(1);
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return {
      suspendedAt: row?.suspendedAt ?? user?.suspendedAt ?? null,
      sessionsRevokedAt: row?.sessionsRevokedAt ?? user?.sessionsRevokedAt ?? null,
    };
  });
  if (dbResult) return dbResult;
  return memory.controls.get(userId) ?? { suspendedAt: null, sessionsRevokedAt: null };
}

export async function setSuspended(userId: number, suspended: boolean, actorUserId: number) {
  const suspendedAt = suspended ? new Date() : null;
  await withDb(async db => {
    await db.insert(userAccountControls).values({ userId, suspendedAt }).onDuplicateKeyUpdate({ set: { suspendedAt } });
    try {
      await db.update(users).set({ suspendedAt }).where(eq(users.id, userId));
    } catch {
      // Column may be absent until 0021 ALTER runs.
    }
    return true;
  });
  const current = memory.controls.get(userId) ?? { suspendedAt: null, sessionsRevokedAt: null };
  memory.controls.set(userId, { ...current, suspendedAt });
  await writeAdminAudit(actorUserId, suspended ? "user.suspend" : "user.unsuspend", { userId });
  await appendModlog({
    action: suspended ? "suspend" : "unsuspend",
    targetType: "user",
    targetId: String(userId),
    reasonCode: suspended ? "ABUSE" : "REINSTATE",
    reason: suspended ? "Account suspended by operator." : "Account reinstated by operator.",
    actorUserId,
  });
  return { userId, suspended };
}

export async function revokeSessions(userId: number, actorUserId: number) {
  const sessionsRevokedAt = new Date();
  await withDb(async db => {
    await db.insert(userAccountControls).values({ userId, sessionsRevokedAt }).onDuplicateKeyUpdate({ set: { sessionsRevokedAt } });
    try {
      await db.update(users).set({ sessionsRevokedAt }).where(eq(users.id, userId));
    } catch {
      // Column may be absent until 0021 ALTER runs.
    }
    return true;
  });
  const current = memory.controls.get(userId) ?? { suspendedAt: null, sessionsRevokedAt: null };
  memory.controls.set(userId, { ...current, sessionsRevokedAt });
  await writeAdminAudit(actorUserId, "user.revoke_sessions", { userId });
  return { userId, sessionsRevokedAt };
}

export async function searchDirectory(query: string) {
  const q = query.trim();
  const dbResult = await withDb(async db => {
    const rows = await db.select({
      id: users.id,
      username: users.username,
      name: users.name,
      email: users.email,
      role: users.role,
      fingerprint: pgpIdentities.fingerprint,
      revokedAt: pgpIdentities.revokedAt,
    }).from(users)
      .leftJoin(pgpIdentities, eq(pgpIdentities.userId, users.id))
      .where(q ? or(
        like(users.username, `%${q}%`),
        like(users.name, `%${q}%`),
        like(users.email, `%${q}%`),
        like(pgpIdentities.fingerprint, `%${q.toUpperCase()}%`),
      ) : sql`1=1`)
      .limit(50);
    const { getUserSky444tBalance } = await import("./ecosystem-pillars-store");
    const controls = await Promise.all(rows.map(async row => ({
      ...row,
      ...(await getAccountControls(row.id)),
      sky444tBalance: await getUserSky444tBalance(row.id),
      status: (await getAccountControls(row.id)).suspendedAt ? "banned" : "active",
    })));
    return controls;
  });
  if (dbResult) return dbResult;
  return [];
}

export async function warnUser(userId: number, actorUserId: number, reason: string) {
  const cleaned = reason.trim().slice(0, 240) || "Operator warning.";
  await writeAdminAudit(actorUserId, "user.warn", { userId, reason: cleaned });
  await appendModlog({
    action: "warn",
    targetType: "user",
    targetId: String(userId),
    reasonCode: "WARN",
    reason: cleaned,
    actorUserId,
  });
  return { userId, warned: true as const, reason: cleaned };
}

export async function setUserRole(userId: number, role: "user" | "admin" | "creator" | "moderator", actorUserId: number) {
  await withDb(async db => {
    await db.update(users).set({ role }).where(eq(users.id, userId));
    return true;
  });
  await writeAdminAudit(actorUserId, "user.role", { userId, role });
  await appendModlog({
    action: role === "admin" || role === "moderator" ? "promote" : "demote",
    targetType: "user",
    targetId: String(userId),
    reasonCode: "ROLE",
    reason: `Role set to ${role}.`,
    actorUserId,
  });
  return { userId, role };
}

export async function lookupRecipient(handleOrFingerprint: string) {
  const raw = handleOrFingerprint.trim().replace(/^@/, "");
  const dbResult = await withDb(async db => {
    const fingerprint = raw.replace(/\s/g, "").toUpperCase();
    const [byFp] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.fingerprint, fingerprint), isNull(pgpIdentities.revokedAt))).limit(1);
    if (byFp) {
      const [user] = await db.select().from(users).where(eq(users.id, byFp.userId)).limit(1);
      return user ? { userId: user.id, username: user.username || user.name, fingerprint: byFp.fingerprint, publicKey: byFp.publicKey } : null;
    }
    const [user] = await db.select().from(users).where(eq(users.username, raw)).limit(1);
    if (!user) return null;
    const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, user.id), isNull(pgpIdentities.revokedAt))).limit(1);
    if (!identity) return null;
    return { userId: user.id, username: user.username || user.name, fingerprint: identity.fingerprint, publicKey: identity.publicKey };
  });
  return dbResult;
}

export async function storeDeadDrop(input: {
  senderUserId: number;
  recipientUserId: number;
  recipientFingerprint: string;
  ciphertext: string;
  ttlSeconds?: number | null;
  burnAfterReading?: boolean;
}) {
  if (!input.ciphertext.includes("BEGIN PGP MESSAGE")) {
    throw new Error("Dead-drop payload must be ASCII-armored PGP ciphertext.");
  }
  if (/BEGIN PGP PRIVATE KEY/i.test(input.ciphertext)) {
    throw new Error("Private key material must never be stored.");
  }
  const createdAt = new Date();
  const ttlSeconds = input.ttlSeconds && input.ttlSeconds > 0 ? Math.min(input.ttlSeconds, 7 * 24 * 3600) : null;
  const expiresAt = ttlSeconds ? new Date(createdAt.getTime() + ttlSeconds * 1000) : null;
  const dbResult = await withDb(async db => {
    const inserted = await db.insert(pgpDeadDrops).values({
      senderUserId: input.senderUserId,
      recipientUserId: input.recipientUserId,
      recipientFingerprint: input.recipientFingerprint,
      ciphertext: input.ciphertext,
      ttlSeconds,
      burnAfterReading: Boolean(input.burnAfterReading),
      expiresAt,
      createdAt,
    });
    return insertId(inserted);
  });
  const row: DeadDropRow = {
    id: dbResult || memory.nextDrop++,
    senderUserId: input.senderUserId,
    recipientUserId: input.recipientUserId,
    recipientFingerprint: input.recipientFingerprint,
    ciphertext: input.ciphertext,
    ttlSeconds,
    burnAfterReading: Boolean(input.burnAfterReading),
    readAt: null,
    burnedAt: null,
    expiresAt,
    createdAt,
  };
  memory.drops.unshift(row);
  return { id: row.id, expiresAt, burnAfterReading: row.burnAfterReading };
}

function isDropLive(drop: DeadDropRow, now = new Date()) {
  if (drop.burnedAt) return false;
  if (drop.expiresAt && drop.expiresAt.getTime() <= now.getTime()) return false;
  return true;
}

export async function listDeadDrops(userId: number) {
  const now = new Date();
  const dbResult = await withDb(async db => {
    const rows = await db.select().from(pgpDeadDrops)
      .where(or(eq(pgpDeadDrops.recipientUserId, userId), eq(pgpDeadDrops.senderUserId, userId)))
      .orderBy(desc(pgpDeadDrops.id))
      .limit(100);
    return rows.filter(row => isDropLive(row as DeadDropRow, now)).map(row => ({
      id: row.id,
      senderUserId: row.senderUserId,
      recipientUserId: row.recipientUserId,
      recipientFingerprint: row.recipientFingerprint,
      burnAfterReading: row.burnAfterReading,
      readAt: row.readAt,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      inbox: row.recipientUserId === userId,
    }));
  });
  if (dbResult) return dbResult;
  return memory.drops.filter(drop => (drop.recipientUserId === userId || drop.senderUserId === userId) && isDropLive(drop, now)).map(drop => ({
    id: drop.id,
    senderUserId: drop.senderUserId,
    recipientUserId: drop.recipientUserId,
    recipientFingerprint: drop.recipientFingerprint,
    burnAfterReading: drop.burnAfterReading,
    readAt: drop.readAt,
    expiresAt: drop.expiresAt,
    createdAt: drop.createdAt,
    inbox: drop.recipientUserId === userId,
  }));
}

export async function readDeadDrop(userId: number, id: number) {
  const now = new Date();
  const db = await getDb();
  if (db) {
    try {
      const [row] = await db.select().from(pgpDeadDrops).where(eq(pgpDeadDrops.id, id)).limit(1);
      if (!row || row.recipientUserId !== userId || !isDropLive(row as DeadDropRow, now)) return null;
      const readAt = now;
      if (row.burnAfterReading) {
        await db.update(pgpDeadDrops).set({ readAt, burnedAt: now, ciphertext: "" }).where(eq(pgpDeadDrops.id, id));
      } else if (!row.readAt) {
        await db.update(pgpDeadDrops).set({ readAt }).where(eq(pgpDeadDrops.id, id));
      }
      return { ...row, readAt, burned: row.burnAfterReading };
    } catch {
      // Fall through to memory when the dead-drop table is unavailable.
    }
  }
  const drop = memory.drops.find(item => item.id === id && item.recipientUserId === userId);
  if (!drop || !isDropLive(drop, now)) return null;
  const ciphertext = drop.ciphertext;
  drop.readAt = now;
  if (drop.burnAfterReading) {
    drop.burnedAt = now;
    drop.ciphertext = "";
  }
  return { ...drop, ciphertext, burned: drop.burnAfterReading };
}

export async function setThreadFlags(threadId: number, flags: { pinned?: boolean; locked?: boolean; hidden?: boolean }, actorUserId: number, reason: string) {
  await withDb(async db => {
    const patch: Record<string, unknown> = {};
    if (flags.pinned != null) patch.pinned = flags.pinned;
    if (flags.locked != null) patch.locked = flags.locked;
    if (flags.hidden != null) patch.hidden = flags.hidden;
    if (Object.keys(patch).length) {
      try {
        await db.update(imageboardThreads).set(patch).where(eq(imageboardThreads.id, threadId));
      } catch {
        // pinned/locked columns may be absent until ALTER runs.
      }
    }
    await db.insert(imageboardThreadFlags).values({
      threadId,
      pinned: Boolean(flags.pinned),
      locked: Boolean(flags.locked),
    }).onDuplicateKeyUpdate({
      set: {
        ...(flags.pinned != null ? { pinned: flags.pinned } : {}),
        ...(flags.locked != null ? { locked: flags.locked } : {}),
      },
    });
    return true;
  });
  const current = memory.threadFlags.get(threadId) ?? { pinned: false, locked: false };
  memory.threadFlags.set(threadId, {
    pinned: flags.pinned ?? current.pinned,
    locked: flags.locked ?? current.locked,
  });
  const action = flags.hidden ? "remove" : flags.locked ? "lock" : flags.pinned ? "pin" : "update";
  await appendModlog({
    action,
    targetType: "thread",
    targetId: String(threadId),
    reasonCode: action.toUpperCase(),
    reason: reason.slice(0, 240) || `Thread ${action}.`,
    actorUserId,
  });
  await writeAdminAudit(actorUserId, `board.${action}`, { threadId, ...flags });
  return { threadId, ...flags };
}

export async function getThreadFlags(threadId: number) {
  const dbResult = await withDb(async db => {
    const [row] = await db.select().from(imageboardThreadFlags).where(eq(imageboardThreadFlags.threadId, threadId)).limit(1);
    return row ? { pinned: row.pinned, locked: row.locked } : { pinned: false, locked: false };
  });
  return dbResult ?? memory.threadFlags.get(threadId) ?? { pinned: false, locked: false };
}

export async function listShopModeration() {
  const dbResult = await withDb(async db => {
    const products = await db.select().from(superShopProducts).limit(100);
    const flags = await db.select().from(superShopModeration);
    const bySku = new Map(flags.map(flag => [flag.sku, flag]));
    return products.map(product => ({
      sku: product.sku,
      title: product.title,
      vendorName: product.vendorName,
      vendorFingerprint: product.vendorFingerprint,
      status: product.status,
      verified: bySku.get(product.sku)?.verified ?? product.pgpVerified,
      flagged: bySku.get(product.sku)?.flagged ?? false,
    }));
  });
  if (dbResult) return dbResult;
  return [];
}

export async function moderateShopListing(input: {
  sku: string;
  vendorFingerprint: string;
  verified?: boolean;
  flagged?: boolean;
  note?: string;
  actorUserId: number;
}) {
  await withDb(async db => {
    await db.insert(superShopModeration).values({
      sku: input.sku,
      vendorFingerprint: input.vendorFingerprint,
      verified: Boolean(input.verified),
      flagged: Boolean(input.flagged),
      note: input.note ?? null,
    }).onDuplicateKeyUpdate({
      set: {
        verified: Boolean(input.verified),
        flagged: Boolean(input.flagged),
        note: input.note ?? null,
      },
    });
    return true;
  });
  memory.shopFlags.set(input.sku, {
    vendorFingerprint: input.vendorFingerprint,
    verified: Boolean(input.verified),
    flagged: Boolean(input.flagged),
    note: input.note ?? null,
  });
  const action = input.flagged ? "flag_vendor" : "verify_vendor";
  await appendModlog({
    action,
    targetType: "listing",
    targetId: input.sku,
    reasonCode: input.flagged ? "VENDOR_FLAG" : "VENDOR_VERIFY",
    reason: input.note || (input.flagged ? "Listing flagged." : "Vendor verified."),
    actorUserId: input.actorUserId,
  });
  await writeAdminAudit(input.actorUserId, `shop.${action}`, input);
  return { sku: input.sku, verified: Boolean(input.verified), flagged: Boolean(input.flagged) };
}

export async function openSandboxDispute(summary: string, openedByUserId: number | null, sku?: string) {
  const createdAt = new Date();
  const dbResult = await withDb(async db => {
    const inserted = await db.insert(sandboxDisputes).values({
      summary: summary.slice(0, 240),
      openedByUserId,
      sku: sku ?? null,
      status: "open",
      createdAt,
    });
    return insertId(inserted);
  });
  const row: DisputeRow = {
    id: dbResult || memory.nextDispute++,
    orderId: null,
    openedByUserId,
    sku: sku ?? null,
    status: "open",
    summary: summary.slice(0, 240),
    resolution: null,
    resolvedBy: null,
    createdAt,
    resolvedAt: null,
  };
  memory.disputes.unshift(row);
  return row;
}

export async function listSandboxDisputes() {
  const dbResult = await withDb(async db => db.select().from(sandboxDisputes).orderBy(desc(sandboxDisputes.id)).limit(50));
  if (dbResult) return dbResult;
  return memory.disputes;
}

export async function resolveSandboxDispute(id: number, resolution: string, actorUserId: number) {
  const resolvedAt = new Date();
  await withDb(async db => {
    await db.update(sandboxDisputes).set({
      status: "resolved",
      resolution: resolution.slice(0, 240),
      resolvedBy: actorUserId,
      resolvedAt,
    }).where(eq(sandboxDisputes.id, id));
    return true;
  });
  const row = memory.disputes.find(item => item.id === id);
  if (row) {
    row.status = "resolved";
    row.resolution = resolution.slice(0, 240);
    row.resolvedBy = actorUserId;
    row.resolvedAt = resolvedAt;
  }
  await appendModlog({
    action: "resolve_dispute",
    targetType: "dispute",
    targetId: String(id),
    reasonCode: "SANDBOX_DISPUTE",
    reason: resolution.slice(0, 240),
    actorUserId,
  });
  await writeAdminAudit(actorUserId, "dispute.resolve", { id, resolution });
  return { id, status: "resolved" as const };
}

export async function assertBoardsWritable() {
  const settings = await getRuntimeSettings();
  if (settings.boardsReadOnly) {
    throw new Error("Boards are read-only.");
  }
}

export async function assertFaucetOpen() {
  const settings = await getRuntimeSettings();
  if (settings.faucetPaused) {
    throw new Error("Sandbox faucet is paused.");
  }
}

export async function assertWagerOpen() {
  const settings = await getRuntimeSettings();
  if (settings.wagerPaused) {
    throw new Error("Sandbox wagers are paused.");
  }
}
