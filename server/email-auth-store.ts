import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "./db";
import { emailAuthAttempts, emailAuthTokens, pgpIdentities, users } from "../drizzle/schema";
import { hashPassword, normalizeEmail, verifyPassword } from "./_core/password";

export type EmailAuthUser = {
  id: number;
  openId: string;
  name: string | null;
  username: string | null;
  email: string | null;
  emailNormalized: string | null;
  passwordHash: string | null;
  loginMethod: string | null;
  role: string;
  verified: boolean;
  emailVerifiedAt: Date | null;
  suspendedAt: Date | null;
};

type TokenRecord = {
  id: string;
  userId: number | null;
  emailNormalized: string;
  purpose: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
};

const memoryUsers = new Map<number, EmailAuthUser>();
const memoryUsersByEmail = new Map<string, number>();
const memoryTokens = new Map<string, TokenRecord>();
const memoryAttempts = new Map<string, { failCount: number; windowStartedAt: number; lockedUntil: number | null }>();
let memoryUserSeq = 1;

const ACCOUNT_WINDOW_MS = 15 * 60 * 1000;
const ACCOUNT_MAX_FAILURES = 8;

export function resetEmailAuthMemory() {
  memoryUsers.clear();
  memoryUsersByEmail.clear();
  memoryTokens.clear();
  memoryAttempts.clear();
  memoryUserSeq = 1;
}

function hashToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function tokenMatches(submitted: string, storedHash: string) {
  const left = Buffer.from(hashToken(submitted), "hex");
  const right = Buffer.from(storedHash, "hex");
  if (left.length !== 32 || right.length !== 32) return false;
  return timingSafeEqual(left, right);
}

function mapUser(row: typeof users.$inferSelect): EmailAuthUser {
  return {
    id: row.id,
    openId: row.openId,
    name: row.name,
    username: row.username,
    email: row.email,
    emailNormalized: row.emailNormalized ?? (row.email ? normalizeEmail(row.email) : null),
    passwordHash: row.passwordHash ?? null,
    loginMethod: row.loginMethod,
    role: row.role,
    verified: row.verified,
    emailVerifiedAt: row.emailVerifiedAt ? new Date(row.emailVerifiedAt) : null,
    suspendedAt: row.suspendedAt ? new Date(row.suspendedAt) : null,
  };
}

export function emailOpenId(emailNormalized: string) {
  return `em:${createHash("sha256").update(emailNormalized, "utf8").digest("hex").slice(0, 32)}`;
}

export async function findUserByEmail(emailNormalized: string): Promise<EmailAuthUser | null> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(users).where(eq(users.emailNormalized, emailNormalized)).limit(1);
    if (row) return mapUser(row);
    const [byEmail] = await db.select().from(users).where(eq(users.email, emailNormalized)).limit(1);
    return byEmail ? mapUser(byEmail) : null;
  }
  const id = memoryUsersByEmail.get(emailNormalized);
  return id ? memoryUsers.get(id) ?? null : null;
}

export async function findUserById(id: number): Promise<EmailAuthUser | null> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ? mapUser(row) : null;
  }
  return memoryUsers.get(id) ?? null;
}

export async function findUserByOpenId(openId: string): Promise<EmailAuthUser | null> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return row ? mapUser(row) : null;
  }
  for (const user of memoryUsers.values()) {
    if (user.openId === openId) return user;
  }
  return null;
}

export async function usernameTaken(username: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return Boolean(row);
  }
  for (const user of memoryUsers.values()) {
    if (user.username === username) return true;
  }
  return false;
}

export async function createEmailUser(options: {
  emailNormalized: string;
  password: string;
  username: string;
}): Promise<EmailAuthUser> {
  const passwordHash = await hashPassword(options.password);
  const openId = emailOpenId(options.emailNormalized);
  const now = new Date();
  const db = await getDb();
  if (db) {
    await db.insert(users).values({
      openId,
      name: options.username,
      username: options.username,
      displayName: options.username,
      email: options.emailNormalized,
      emailNormalized: options.emailNormalized,
      passwordHash,
      loginMethod: "email",
      role: "user",
      lastSignedIn: now,
    });
    const created = await findUserByEmail(options.emailNormalized);
    if (!created) throw new Error("Account could not be created.");
    return created;
  }
  const user: EmailAuthUser = {
    id: memoryUserSeq++,
    openId,
    name: options.username,
    username: options.username,
    email: options.emailNormalized,
    emailNormalized: options.emailNormalized,
    passwordHash,
    loginMethod: "email",
    role: "user",
    verified: false,
    emailVerifiedAt: null,
    suspendedAt: null,
  };
  memoryUsers.set(user.id, user);
  memoryUsersByEmail.set(options.emailNormalized, user.id);
  return user;
}

export async function attachEmailToUser(userId: number, emailNormalized: string, password: string): Promise<EmailAuthUser | null> {
  const passwordHash = await hashPassword(password);
  const db = await getDb();
  if (db) {
    await db.update(users).set({
      email: emailNormalized,
      emailNormalized,
      passwordHash,
    }).where(eq(users.id, userId));
    return findUserById(userId);
  }
  const user = memoryUsers.get(userId);
  if (!user) return null;
  if (user.emailNormalized) memoryUsersByEmail.delete(user.emailNormalized);
  user.email = emailNormalized;
  user.emailNormalized = emailNormalized;
  user.passwordHash = passwordHash;
  memoryUsersByEmail.set(emailNormalized, user.id);
  return user;
}

export async function setUserPassword(userId: number, password: string): Promise<void> {
  const passwordHash = await hashPassword(password);
  const db = await getDb();
  if (db) {
    await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
    return;
  }
  const user = memoryUsers.get(userId);
  if (user) user.passwordHash = passwordHash;
}

export async function markEmailVerified(userId: number): Promise<void> {
  const now = new Date();
  const db = await getDb();
  if (db) {
    await db.update(users).set({ emailVerifiedAt: now, verified: true }).where(eq(users.id, userId));
    return;
  }
  const user = memoryUsers.get(userId);
  if (user) {
    user.emailVerifiedAt = now;
    user.verified = true;
  }
}

export async function touchLastSignedIn(userId: number): Promise<void> {
  const now = new Date();
  const db = await getDb();
  if (db) {
    await db.update(users).set({ lastSignedIn: now }).where(eq(users.id, userId));
    return;
  }
}

export async function userHasPgpIdentity(userId: number): Promise<boolean> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, userId), isNull(pgpIdentities.revokedAt))).limit(1);
    return Boolean(row);
  }
  return false;
}

export async function fingerprintTaken(fingerprint: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const [row] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.fingerprint, fingerprint)).limit(1);
  return Boolean(row);
}

export async function attachPgpIdentity(userId: number, fingerprint: string, publicKey: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.insert(pgpIdentities).values({ userId, fingerprint, publicKey });
}

export async function checkPassword(user: EmailAuthUser | null, password: string): Promise<boolean> {
  return verifyPassword(password, user?.passwordHash);
}

export async function isAccountLocked(accountKey: string, now = Date.now()): Promise<boolean> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(emailAuthAttempts).where(eq(emailAuthAttempts.accountKey, accountKey)).limit(1);
    if (!row?.lockedUntil) return false;
    return new Date(row.lockedUntil).getTime() > now;
  }
  const row = memoryAttempts.get(accountKey);
  return Boolean(row?.lockedUntil && row.lockedUntil > now);
}

export async function recordAccountFailure(accountKey: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(emailAuthAttempts).where(eq(emailAuthAttempts.accountKey, accountKey)).limit(1);
    if (!row) {
      await db.insert(emailAuthAttempts).values({
        accountKey,
        failCount: 1,
        windowStartedAt: new Date(now),
      });
      return;
    }
    const windowStart = new Date(row.windowStartedAt).getTime();
    const failCount = now - windowStart > ACCOUNT_WINDOW_MS ? 1 : row.failCount + 1;
    const lockedUntil = failCount >= ACCOUNT_MAX_FAILURES ? new Date(now + ACCOUNT_WINDOW_MS) : null;
    await db.update(emailAuthAttempts).set({
      failCount,
      windowStartedAt: failCount === 1 ? new Date(now) : row.windowStartedAt,
      lockedUntil,
    }).where(eq(emailAuthAttempts.accountKey, accountKey));
    return;
  }
  const row = memoryAttempts.get(accountKey) ?? { failCount: 0, windowStartedAt: now, lockedUntil: null };
  if (now - row.windowStartedAt > ACCOUNT_WINDOW_MS) {
    row.failCount = 1;
    row.windowStartedAt = now;
    row.lockedUntil = null;
  } else {
    row.failCount += 1;
    if (row.failCount >= ACCOUNT_MAX_FAILURES) row.lockedUntil = now + ACCOUNT_WINDOW_MS;
  }
  memoryAttempts.set(accountKey, row);
}

export async function clearAccountFailures(accountKey: string): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.delete(emailAuthAttempts).where(eq(emailAuthAttempts.accountKey, accountKey));
    return;
  }
  memoryAttempts.delete(accountKey);
}

export async function issueEmailToken(options: {
  userId: number | null;
  emailNormalized: string;
  purpose: "verify" | "reset" | "magic" | "otp" | "pgp-recover";
  ttlMs: number;
  numeric?: boolean;
}): Promise<string> {
  const raw = options.numeric
    ? String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, "0")
    : randomBytes(32).toString("hex");
  const record: TokenRecord = {
    id: randomUUID(),
    userId: options.userId,
    emailNormalized: options.emailNormalized,
    purpose: options.purpose,
    tokenHash: hashToken(raw),
    expiresAt: new Date(Date.now() + options.ttlMs),
    consumedAt: null,
  };
  const db = await getDb();
  if (db) {
    await db.insert(emailAuthTokens).values({
      id: record.id,
      userId: record.userId,
      emailNormalized: record.emailNormalized,
      purpose: record.purpose,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
    });
  }
  memoryTokens.set(record.id, record);
  return raw;
}

export async function consumeEmailToken(options: {
  emailNormalized: string;
  purpose: "verify" | "reset" | "magic" | "otp" | "pgp-recover";
  token: string;
}): Promise<TokenRecord | null> {
  const now = new Date();
  const db = await getDb();
  const candidates: TokenRecord[] = [];
  if (db) {
    const rows = await db.select().from(emailAuthTokens).where(and(
      eq(emailAuthTokens.emailNormalized, options.emailNormalized),
      eq(emailAuthTokens.purpose, options.purpose),
      isNull(emailAuthTokens.consumedAt),
      gt(emailAuthTokens.expiresAt, now),
    ));
    for (const row of rows) {
      candidates.push({
        id: row.id,
        userId: row.userId,
        emailNormalized: row.emailNormalized,
        purpose: row.purpose,
        tokenHash: row.tokenHash,
        expiresAt: new Date(row.expiresAt),
        consumedAt: row.consumedAt ? new Date(row.consumedAt) : null,
      });
    }
  } else {
    for (const record of memoryTokens.values()) {
      if (
        record.emailNormalized === options.emailNormalized
        && record.purpose === options.purpose
        && !record.consumedAt
        && record.expiresAt.getTime() > now.getTime()
      ) {
        candidates.push(record);
      }
    }
  }
  const matched = candidates.find((record) => tokenMatches(options.token, record.tokenHash));
  if (!matched) return null;
  if (db) {
    await db.update(emailAuthTokens).set({ consumedAt: now }).where(and(
      eq(emailAuthTokens.id, matched.id),
      isNull(emailAuthTokens.consumedAt),
    ));
  }
  matched.consumedAt = now;
  memoryTokens.set(matched.id, matched);
  return matched;
}

export function seedMemoryUserForTests(user: EmailAuthUser) {
  memoryUsers.set(user.id, user);
  if (user.emailNormalized) memoryUsersByEmail.set(user.emailNormalized, user.id);
  memoryUserSeq = Math.max(memoryUserSeq, user.id + 1);
}
