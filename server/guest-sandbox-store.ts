import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { guestSandboxSessions, guestWelcomeClaims } from "../drizzle/schema-extended";
import {
  GUEST_SANDBOX_DISCLAIMER,
  GUEST_SANDBOX_MAX_SPINS,
  GUEST_SANDBOX_TTL_MS,
  GUEST_WELCOME_BONUS_SKY444T,
  capGuestPending,
  pickGuestSpin,
} from "@shared/guest-sandbox";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";

type SessionRow = {
  nonce: string;
  spinsUsed: number;
  pendingWinnings: number;
  charityPoints: number;
  lastSpinJson: string | null;
  claimedByUserId: number | null;
  expiresAt: Date;
  createdAt: Date;
};

type ClaimRow = {
  userId: number;
  nonce: string | null;
  amount: number;
  claimedAt: Date;
};

const memory = {
  sessions: new Map<string, SessionRow>(),
  claims: new Map<number, ClaimRow>(),
};

let fallbackSecret: string | null = null;

function signingSecret() {
  const secret = process.env.JWT_SECRET ?? "";
  if (secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is required to sign guest sandbox tokens.");
  }
  if (!fallbackSecret) fallbackSecret = randomBytes(32).toString("hex");
  return fallbackSecret;
}

function signPayload(payload: string) {
  return createHmac("sha256", signingSecret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function issueGuestToken(nonce: string, expiresAt: Date) {
  const payload = Buffer.from(JSON.stringify({ nonce, exp: expiresAt.getTime() }), "utf8").toString("base64url");
  return `${payload}.${signPayload(payload)}`;
}

export function verifyGuestToken(token: string): { nonce: string; exp: number } | null {
  if (typeof token !== "string" || token.length < 20 || token.length > 512) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  if (!safeEqual(signature, signPayload(payload))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { nonce?: string; exp?: number };
    if (!parsed.nonce || typeof parsed.nonce !== "string" || parsed.nonce.length < 16 || parsed.nonce.length > 64) return null;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { nonce: parsed.nonce, exp: parsed.exp };
  } catch {
    return null;
  }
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

function publicState(row: SessionRow, token?: string) {
  return {
    nonce: row.nonce,
    token: token ?? issueGuestToken(row.nonce, row.expiresAt),
    spinsUsed: row.spinsUsed,
    spinsRemaining: Math.max(0, GUEST_SANDBOX_MAX_SPINS - row.spinsUsed),
    pendingWinnings: row.pendingWinnings,
    charityPoints: row.charityPoints,
    maxSpins: GUEST_SANDBOX_MAX_SPINS,
    welcomeBonus: GUEST_WELCOME_BONUS_SKY444T,
    lastSpin: row.lastSpinJson ? JSON.parse(row.lastSpinJson) : null,
    expiresAt: row.expiresAt.toISOString(),
    claimed: Boolean(row.claimedByUserId),
    disclaimer: GUEST_SANDBOX_DISCLAIMER,
  };
}

async function loadSession(nonce: string): Promise<SessionRow | null> {
  const cached = memory.sessions.get(nonce);
  if (cached) return cached;
  return withDb(async (db) => {
    const [row] = await db.select().from(guestSandboxSessions).where(eq(guestSandboxSessions.nonce, nonce)).limit(1);
    if (!row) return null;
    const mapped: SessionRow = {
      nonce: row.nonce,
      spinsUsed: row.spinsUsed,
      pendingWinnings: row.pendingWinnings,
      charityPoints: row.charityPoints,
      lastSpinJson: row.lastSpinJson,
      claimedByUserId: row.claimedByUserId,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    };
    memory.sessions.set(nonce, mapped);
    return mapped;
  }, null);
}

async function saveSession(row: SessionRow) {
  memory.sessions.set(row.nonce, row);
  await withDb(async (db) => {
    await db.insert(guestSandboxSessions).values({
      nonce: row.nonce,
      spinsUsed: row.spinsUsed,
      pendingWinnings: row.pendingWinnings,
      charityPoints: row.charityPoints,
      lastSpinJson: row.lastSpinJson,
      claimedByUserId: row.claimedByUserId,
      expiresAt: row.expiresAt,
    }).onDuplicateKeyUpdate({
      set: {
        spinsUsed: row.spinsUsed,
        pendingWinnings: row.pendingWinnings,
        charityPoints: row.charityPoints,
        lastSpinJson: row.lastSpinJson,
        claimedByUserId: row.claimedByUserId,
        expiresAt: row.expiresAt,
      },
    });
    return true;
  }, false);
}

export async function startGuestSandbox(existingToken?: string | null) {
  if (existingToken) {
    const verified = verifyGuestToken(existingToken);
    if (verified) {
      const existing = await loadSession(verified.nonce);
      if (existing && existing.expiresAt.getTime() > Date.now()) {
        return publicState(existing, existingToken);
      }
    }
  }
  const nonce = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + GUEST_SANDBOX_TTL_MS);
  const row: SessionRow = {
    nonce,
    spinsUsed: 0,
    pendingWinnings: 0,
    charityPoints: 0,
    lastSpinJson: null,
    claimedByUserId: null,
    expiresAt,
    createdAt: new Date(),
  };
  await saveSession(row);
  return publicState(row);
}

export async function getGuestSandboxState(token: string) {
  const verified = verifyGuestToken(token);
  if (!verified) return { success: false as const, message: "Guest sandbox token is invalid or expired." };
  const row = await loadSession(verified.nonce);
  if (!row || row.expiresAt.getTime() <= Date.now()) {
    return { success: false as const, message: "Guest sandbox session expired. Start a new demo." };
  }
  return { success: true as const, ...publicState(row, token) };
}

export async function playGuestDemoSpin(token: string) {
  const verified = verifyGuestToken(token);
  if (!verified) return { success: false as const, message: "Guest sandbox token is invalid or expired." };
  const row = await loadSession(verified.nonce);
  if (!row || row.expiresAt.getTime() <= Date.now()) {
    return { success: false as const, message: "Guest sandbox session expired. Start a new demo." };
  }
  if (row.claimedByUserId) {
    return { success: false as const, message: "This guest pot was already claimed." };
  }
  if (row.spinsUsed >= GUEST_SANDBOX_MAX_SPINS) {
    return { success: false as const, message: "All 3 demo spins are used. Claim your pending SKY444T with a 1-Tap PGP key." };
  }
  const roll = randomBytes(2).readUInt16BE(0);
  const outcome = pickGuestSpin(roll);
  const pendingWinnings = capGuestPending(row.pendingWinnings + outcome.pendingSky444t);
  const spin = {
    symbol: outcome.symbol,
    label: outcome.label,
    pendingSky444t: outcome.pendingSky444t,
    charityPoints: outcome.charityPoints,
    pendingWinnings,
    spinNumber: row.spinsUsed + 1,
  };
  const next: SessionRow = {
    ...row,
    spinsUsed: row.spinsUsed + 1,
    pendingWinnings,
    charityPoints: row.charityPoints + outcome.charityPoints,
    lastSpinJson: JSON.stringify(spin),
  };
  await saveSession(next);
  return {
    success: true as const,
    spin,
    showClaimModal: next.spinsUsed >= GUEST_SANDBOX_MAX_SPINS,
    ...publicState(next, token),
  };
}

async function loadClaim(userId: number): Promise<ClaimRow | null> {
  const cached = memory.claims.get(userId);
  if (cached) return cached;
  return withDb(async (db) => {
    const [row] = await db.select().from(guestWelcomeClaims).where(eq(guestWelcomeClaims.userId, userId)).limit(1);
    if (!row) return null;
    const mapped = { userId: row.userId, nonce: row.nonce, amount: row.amount, claimedAt: row.claimedAt };
    memory.claims.set(userId, mapped);
    return mapped;
  }, null);
}

export async function claimGuestWelcomeBonus(userId: number, token?: string | null) {
  const existing = await loadClaim(userId);
  if (existing) {
    return {
      success: true as const,
      alreadyClaimed: true,
      amount: 0,
      balance: await getUserSky444tBalance(userId),
      disclaimer: GUEST_SANDBOX_DISCLAIMER,
    };
  }

  let nonce: string | null = null;
  if (token) {
    const verified = verifyGuestToken(token);
    if (!verified) return { success: false as const, message: "Guest sandbox token is invalid or expired." };
    const session = await loadSession(verified.nonce);
    if (!session) return { success: false as const, message: "Guest sandbox session was not found." };
    if (session.claimedByUserId && session.claimedByUserId !== userId) {
      return { success: false as const, message: "This guest pot was already claimed by another account." };
    }
    nonce = session.nonce;
    session.claimedByUserId = userId;
    await saveSession(session);
  }

  const credited = await creditSandboxAmount(userId, GUEST_WELCOME_BONUS_SKY444T, "guestWelcomeBonus", nonce ?? `user:${userId}`);
  if (!credited.success) return credited;

  const claim: ClaimRow = { userId, nonce, amount: GUEST_WELCOME_BONUS_SKY444T, claimedAt: new Date() };
  memory.claims.set(userId, claim);
  await withDb(async (db) => {
    await db.insert(guestWelcomeClaims).values({
      userId,
      nonce,
      amount: GUEST_WELCOME_BONUS_SKY444T,
    });
    return true;
  }, false);

  try {
    const quests = await import("./starter-quest-store");
    await quests.completeStarterStep(userId, "save-pgp-key");
  } catch {
    // Starter quests stay optional if their tables are not migrated yet.
  }

  return {
    success: true as const,
    alreadyClaimed: false,
    amount: credited.amount,
    balance: credited.balance,
    token: SKY444T_TOKEN.symbol,
    disclaimer: GUEST_SANDBOX_DISCLAIMER,
  };
}

export function resetGuestSandboxMemoryForTests() {
  memory.sessions.clear();
  memory.claims.clear();
}
