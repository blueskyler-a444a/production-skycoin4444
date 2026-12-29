import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "./db";
import { pgpDecryptChallenges, pgpIdentities, users } from "../drizzle/schema";
import {
  DECRYPT_CODE_TTL_MS,
  buildDecryptChallengeText,
  decryptCodesMatch,
  encryptChallengeToPublicKey,
  generateDecryptCode,
  hashDecryptCode,
  normalizeDecryptCode,
} from "./_core/pgp-decrypt";
import { fingerprintOf, readArmoredPublicKey } from "./_core/pgp-crypto";
import { getAntiPhishingPhrase, getRuntimeSettings } from "./trust-store";
import { isPgpRegistrationEnabled } from "./_core/pgp-flag";

export type DecryptChallengeRecord = {
  id: string;
  purpose: "login" | "register" | "link";
  userId: number | null;
  username: string | null;
  fingerprint: string;
  publicKey: string;
  codeHash: string;
  encryptedMessage: string;
  expiresAt: Date;
  consumedAt: Date | null;
};

const memory = new Map<string, DecryptChallengeRecord>();

function affectedRows(result: unknown): number {
  return Number((result as any)?.[0]?.affectedRows ?? (result as any)?.rowsAffected ?? 0);
}

export function resetDecryptMemory() {
  memory.clear();
}

export function peekDecryptChallengeForTests(id: string) {
  return memory.get(id) ?? null;
}

export async function issueDecryptChallenge(options: {
  purpose: "login" | "register" | "link";
  publicKey: string;
  username?: string;
  userId?: number;
  now?: Date;
  ttlMs?: number;
  code?: string;
}) {
  const now = options.now ?? new Date();
  const key = await readArmoredPublicKey(options.publicKey);
  const fingerprint = fingerprintOf(key);
  const db = await getDb();

  let userId: number | null = null;
  let username = options.username?.trim() || null;
  let antiPhishingPhrase: string | null = null;

  if (options.purpose === "register") {
    const settings = await getRuntimeSettings();
    if (!isPgpRegistrationEnabled() || !settings.registrationOpen) {
      throw Object.assign(new Error("PGP enrollment is disabled on this host."), { status: 503 });
    }
    if (!username || !/^[a-zA-Z0-9_]{3,32}$/.test(username)) {
      throw Object.assign(new Error("Username must be 3-32 letters, numbers, or underscores."), { status: 400 });
    }
    if (db) {
      const [existingFingerprint] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.fingerprint, fingerprint)).limit(1);
      if (existingFingerprint) throw Object.assign(new Error("This PGP fingerprint is already registered."), { status: 409 });
      const [existingUsername] = await db.select().from(users).where(eq(users.username, username)).limit(1);
      if (existingUsername) throw Object.assign(new Error("That username is already taken."), { status: 409 });
    }
  } else if (options.purpose === "link") {
    if (!options.userId) {
      throw Object.assign(new Error("Authentication required to link a PGP key."), { status: 401 });
    }
    userId = options.userId;
    if (db) {
      const [existingFingerprint] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.fingerprint, fingerprint)).limit(1);
      if (existingFingerprint) throw Object.assign(new Error("This PGP fingerprint is already registered."), { status: 409 });
      const [existingIdentity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, options.userId), isNull(pgpIdentities.revokedAt))).limit(1);
      if (existingIdentity) throw Object.assign(new Error("This account already has a PGP key."), { status: 409 });
    }
  } else {
    if (db) {
      const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.fingerprint, fingerprint), isNull(pgpIdentities.revokedAt))).limit(1);
      if (!identity) throw Object.assign(new Error("Unable to issue a login challenge."), { status: 401 });
      userId = identity.userId;
      const [user] = await db.select().from(users).where(eq(users.id, identity.userId)).limit(1);
      username = user?.username || user?.name || username;
      antiPhishingPhrase = await getAntiPhishingPhrase(identity.userId);
    } else if (options.username) {
      username = options.username;
    }
  }

  const code = options.code ?? generateDecryptCode();
  const expiresAt = new Date(now.getTime() + (options.ttlMs ?? DECRYPT_CODE_TTL_MS));
  const plaintext = buildDecryptChallengeText({
    purpose: options.purpose,
    username,
    fingerprint,
    code,
    expiresAt,
    antiPhishingPhrase,
  });
  const encryptedMessage = await encryptChallengeToPublicKey(options.publicKey, plaintext);
  const record: DecryptChallengeRecord = {
    id: randomUUID(),
    purpose: options.purpose,
    userId,
    username,
    fingerprint,
    publicKey: options.publicKey,
    codeHash: hashDecryptCode(code),
    encryptedMessage,
    expiresAt,
    consumedAt: null,
  };

  if (db) {
    await db.insert(pgpDecryptChallenges).values({
      id: record.id,
      purpose: record.purpose,
      userId: record.userId,
      username: record.username,
      fingerprint: record.fingerprint,
      publicKey: record.publicKey,
      codeHash: record.codeHash,
      encryptedMessage: record.encryptedMessage,
      expiresAt: record.expiresAt,
    });
  }
  memory.set(record.id, record);

  return {
    challengeId: record.id,
    encryptedMessage,
    expiresAt: expiresAt.toISOString(),
    fingerprint,
    antiPhishingPhrase,
    method: "decrypt-a-code" as const,
    ttlSeconds: Math.round((options.ttlMs ?? DECRYPT_CODE_TTL_MS) / 1000),
    plaintextForTests: plaintext,
    codeForTests: code,
  };
}

async function loadChallenge(challengeId: string): Promise<DecryptChallengeRecord | null> {
  const db = await getDb();
  if (db) {
    const [row] = await db.select().from(pgpDecryptChallenges).where(eq(pgpDecryptChallenges.id, challengeId)).limit(1);
    if (!row) return memory.get(challengeId) ?? null;
    return {
      id: row.id,
      purpose: row.purpose === "register" ? "register" : row.purpose === "link" ? "link" : "login",
      userId: row.userId,
      username: row.username,
      fingerprint: row.fingerprint,
      publicKey: row.publicKey,
      codeHash: row.codeHash,
      encryptedMessage: row.encryptedMessage,
      expiresAt: new Date(row.expiresAt),
      consumedAt: row.consumedAt ? new Date(row.consumedAt) : null,
    };
  }
  return memory.get(challengeId) ?? null;
}

export async function verifyDecryptChallenge(options: {
  challengeId: string;
  code: string;
  now?: Date;
}) {
  const now = options.now ?? new Date();
  const pending = await loadChallenge(options.challengeId);
  if (!pending || pending.consumedAt || pending.expiresAt.getTime() <= now.getTime()) {
    throw Object.assign(new Error("Challenge expired or already used. Request a new one."), { status: 401 });
  }
  const submitted = normalizeDecryptCode(options.code);
  if (!decryptCodesMatch(submitted, pending.codeHash)) {
    throw Object.assign(new Error("Decrypted code did not match."), { status: 401 });
  }

  const db = await getDb();
  if (db) {
    const consumed = await db.update(pgpDecryptChallenges).set({ consumedAt: now }).where(and(
      eq(pgpDecryptChallenges.id, pending.id),
      isNull(pgpDecryptChallenges.consumedAt),
      gt(pgpDecryptChallenges.expiresAt, now),
    ));
    if (affectedRows(consumed) !== 1) {
      throw Object.assign(new Error("Challenge was already consumed. Request a new one."), { status: 401 });
    }
  } else if (pending.consumedAt) {
    throw Object.assign(new Error("Challenge was already consumed. Request a new one."), { status: 401 });
  }

  pending.consumedAt = now;
  memory.set(pending.id, pending);
  return pending;
}
