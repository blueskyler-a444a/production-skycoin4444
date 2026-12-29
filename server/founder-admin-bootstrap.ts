import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import { sky444tLedger } from "../drizzle/schema-extended";
import { fingerprintOf, readArmoredPublicKey } from "./_core/pgp-crypto";
import {
  FOUNDER_ADMIN_PROFILE,
  FOUNDER_PGP_FINGERPRINT,
  FOUNDER_PGP_PUBLIC_KEY,
  founderPublicKeyContainsPrivateMaterial,
  isAdminPgpFingerprint,
  normalizePgpFingerprint,
} from "./_core/admin-pgp";

export type FounderBootstrapResult = {
  ok: boolean;
  skipped: boolean;
  created: boolean;
  promoted: boolean;
  reason?: string;
};

const FOUNDER_DEMO_GRANT_REF = "founder-admin-demo-coins-v1";

async function ensureFounderDemoCoins(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  userId: number,
) {
  const [existingGrant] = await db
    .select({ id: sky444tLedger.id })
    .from(sky444tLedger)
    .where(and(eq(sky444tLedger.userId, userId), eq(sky444tLedger.ref, FOUNDER_DEMO_GRANT_REF)))
    .limit(1);
  if (existingGrant) return;
  await db.insert(sky444tLedger).values({
    userId,
    amount: 25_000,
    reason: "founderDemoGrant",
    ref: FOUNDER_DEMO_GRANT_REF,
  });
}

function founderOpenId() {
  return `pgp:${FOUNDER_PGP_FINGERPRINT}`.slice(0, 64);
}

async function founderEmailPatch(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  userId?: number,
): Promise<{ email?: string; emailNormalized?: string }> {
  const email = FOUNDER_ADMIN_PROFILE.email;
  const emailNormalized = email.toLowerCase();
  const [owner] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.emailNormalized, emailNormalized))
    .limit(1);
  if (owner && owner.id !== userId) return {};
  return { email, emailNormalized };
}

export async function ensureAdminRoleForFingerprint(userId: number, fingerprint: string): Promise<boolean> {
  if (!isAdminPgpFingerprint(fingerprint)) return false;
  try {
    const db = await getDb();
    if (!db) return false;
    await db.update(users).set({ role: "admin" }).where(eq(users.id, userId));
    return true;
  } catch {
    return false;
  }
}

export async function ensureAdminRoleForUser<T extends { id: number; openId: string; role: string }>(
  user: T,
  fingerprint?: string | null,
): Promise<T> {
  const candidate = fingerprint || user.openId;
  if (!isAdminPgpFingerprint(candidate) && !isAdminPgpFingerprint(user.openId)) {
    return user;
  }
  if (user.role === "admin") return user;
  const promoted = await ensureAdminRoleForFingerprint(user.id, fingerprint || user.openId);
  return promoted ? { ...user, role: "admin" } : user;
}

/**
 * Idempotent founder bootstrap. Stores the public key only.
 * Never throws: tests and hosts without a database skip cleanly.
 */
export async function bootstrapFounderPgpAdmin(): Promise<FounderBootstrapResult> {
  try {
    if (founderPublicKeyContainsPrivateMaterial()) {
      return { ok: false, skipped: true, created: false, promoted: false, reason: "private-key-rejected" };
    }
    const db = await getDb();
    if (!db) {
      return { ok: true, skipped: true, created: false, promoted: false, reason: "database-unavailable" };
    }

    const key = await readArmoredPublicKey(FOUNDER_PGP_PUBLIC_KEY);
    const fingerprint = fingerprintOf(key);
    if (normalizePgpFingerprint(fingerprint) !== FOUNDER_PGP_FINGERPRINT) {
      return { ok: false, skipped: true, created: false, promoted: false, reason: "fingerprint-mismatch" };
    }

    const [existingIdentity] = await db
      .select()
      .from(pgpIdentities)
      .where(and(eq(pgpIdentities.fingerprint, FOUNDER_PGP_FINGERPRINT), isNull(pgpIdentities.revokedAt)))
      .limit(1);

    if (existingIdentity) {
      await db.update(users).set({
        role: "admin",
        ...(await founderEmailPatch(db, existingIdentity.userId)),
        name: FOUNDER_ADMIN_PROFILE.name,
        displayName: FOUNDER_ADMIN_PROFILE.displayName,
      }).where(eq(users.id, existingIdentity.userId));
      await ensureFounderDemoCoins(db, existingIdentity.userId);
      if (existingIdentity.publicKey !== FOUNDER_PGP_PUBLIC_KEY) {
        await db.update(pgpIdentities).set({ publicKey: FOUNDER_PGP_PUBLIC_KEY }).where(eq(pgpIdentities.id, existingIdentity.id));
      }
      return { ok: true, skipped: false, created: false, promoted: true };
    }

    const openId = founderOpenId();
    const [existingUser] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    let userId = existingUser?.id;
    if (!existingUser) {
      const [usernameOwner] = await db.select().from(users).where(eq(users.username, FOUNDER_ADMIN_PROFILE.username)).limit(1);
      const username = usernameOwner ? `${FOUNDER_ADMIN_PROFILE.username}_pgp` : FOUNDER_ADMIN_PROFILE.username;
      await db.insert(users).values({
        openId,
        name: FOUNDER_ADMIN_PROFILE.name,
        username,
        displayName: FOUNDER_ADMIN_PROFILE.displayName,
        ...(await founderEmailPatch(db)),
        loginMethod: "pgp",
        role: "admin",
        lastSignedIn: new Date(),
      });
      const [created] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
      userId = created?.id;
    } else {
      await db.update(users).set({
        role: "admin",
        ...(await founderEmailPatch(db, existingUser.id)),
        name: FOUNDER_ADMIN_PROFILE.name,
        displayName: FOUNDER_ADMIN_PROFILE.displayName,
        loginMethod: "pgp",
      }).where(eq(users.id, existingUser.id));
    }

    if (!userId) {
      return { ok: false, skipped: false, created: false, promoted: false, reason: "user-missing" };
    }

    const [identityForUser] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, userId)).limit(1);
    if (!identityForUser) {
      await db.insert(pgpIdentities).values({
        userId,
        fingerprint: FOUNDER_PGP_FINGERPRINT,
        publicKey: FOUNDER_PGP_PUBLIC_KEY,
      });
    }

    await ensureFounderDemoCoins(db, userId);
    return { ok: true, skipped: false, created: !existingUser, promoted: true };
  } catch (error) {
    console.warn("[FounderAdmin] Bootstrap skipped:", error instanceof Error ? error.message : "unknown");
    return { ok: true, skipped: true, created: false, promoted: false, reason: "bootstrap-error" };
  }
}
