import type { Express, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { COOKIE_NAME } from "@shared/const";
import { getDb } from "../db";
import {
  pgpIdentities,
  pgpLoginChallenges,
  pgpRegistrationChallenges,
  users,
} from "../../drizzle/schema";
import { sdk } from "./sdk";
import { getSessionCookieOptions } from "./cookies";
import { isPgpRegistrationEnabled } from "./pgp-flag";
import {
  fingerprintOf,
  isValidFingerprint,
  normalizeFingerprint,
  readArmoredPublicKey,
  verifySignedChallenge,
} from "./pgp-crypto";
import { issueDecryptChallenge, verifyDecryptChallenge } from "../pgp-decrypt-store";
import { getAntiPhishingPhrase, getRuntimeSettings } from "../trust-store";
import { ensureAdminRoleForFingerprint } from "../founder-admin-bootstrap";
import { mysqlRateLimitStore } from "./rate-limit-store";
import { isEmailLoginEnabled, isEmailProviderConfigured } from "./email-flag";
import { consumeEmailToken, findUserByEmail, issueEmailToken } from "../email-auth-store";
import { sendAuthEmail } from "../email-provider";
import { normalizeEmail } from "./password";

const challengeLifetimeMs = 5 * 60 * 1000;
const usernamePattern = /^[a-zA-Z0-9_]{3,32}$/;
const sessionTtlMs = 8 * 60 * 60 * 1000;

function fail(res: Response, status: number, error: string) {
  const code = status === 400 ? "BAD_REQUEST" : status === 401 ? "UNAUTHORIZED" : status === 403 ? "FORBIDDEN" : status === 409 ? "CONFLICT" : status === 429 ? "RATE_LIMITED" : status === 503 ? "UNAVAILABLE" : "INTERNAL";
  res.status(status).json({ error, code });
}

function affectedRows(result: unknown): number {
  return Number((result as any)?.[0]?.affectedRows ?? (result as any)?.rowsAffected ?? 0);
}

async function issueSession(req: Request, res: Response, user: { openId: string; name: string | null }, fingerprint: string) {
  const token = await sdk.createSessionToken(user.openId, {
    name: user.name || user.openId,
    expiresInMs: sessionTtlMs,
  });
  res.cookie(COOKIE_NAME, token, {
    ...getSessionCookieOptions(req),
    maxAge: sessionTtlMs,
    sameSite: "lax",
  });
  res.json({
    success: true,
    username: user.name,
    fingerprint,
    expiresInSeconds: 28800,
  });
}

export function registerPgpAuthRoutes(app: Express) {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
    store: mysqlRateLimitStore("pgp"),
  });

  app.get("/api/auth/pgp/status", async (_req: Request, res: Response) => {
    const settings = await getRuntimeSettings();
    res.json({
      registrationEnabled: isPgpRegistrationEnabled() && settings.registrationOpen,
      loginAvailable: true,
      algorithm: "OpenPGP decrypt-a-code",
      clearsignAvailable: true,
      privateKeysStayOnDevice: true,
    });
  });

  // Registration is gated by ENABLE_PGP_REGISTRATION / PGP_REGISTRATION_ENABLED.
  // Production defaults stay false. A public key alone never creates an account.
  app.post("/api/auth/pgp/register/challenge", limiter, async (req: Request, res: Response) => {
    if (!isPgpRegistrationEnabled()) {
      return fail(res, 503, "PGP enrollment is disabled. Set ENABLE_PGP_REGISTRATION=true only after review, and never in production by default.");
    }
    try {
      const username = String(req.body?.username ?? "").trim();
      const publicKey = String(req.body?.publicKey ?? "");
      if (!usernamePattern.test(username)) {
        return fail(res, 400, "Username must be 3-32 letters, numbers, or underscores.");
      }
      const key = await readArmoredPublicKey(publicKey);
      const fingerprint = fingerprintOf(key);
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      const [existingFingerprint] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.fingerprint, fingerprint)).limit(1);
      if (existingFingerprint) return fail(res, 409, "This PGP fingerprint is already registered.");
      const [existingUsername] = await db.select().from(users).where(eq(users.username, username)).limit(1);
      if (existingUsername) return fail(res, 409, "That username is already taken.");
      const challenge = `SKYCOIN4444 REGISTER\nUsername: ${username}\nFingerprint: ${fingerprint}\nNonce: ${randomBytes(32).toString("hex")}\nIssued: ${new Date().toISOString()}\nPurpose: Prove possession of this key to create the account.`;
      const id = randomUUID();
      const expiresAt = new Date(Date.now() + challengeLifetimeMs);
      await db.insert(pgpRegistrationChallenges).values({
        id,
        username,
        fingerprint,
        publicKey,
        challenge,
        expiresAt,
      });
      res.json({
        challengeId: id,
        challenge,
        fingerprint,
        expiresAt: expiresAt.toISOString(),
        algorithm: "OpenPGP detached signature",
      });
    } catch (error) {
      fail(res, 400, error instanceof Error ? error.message : "Could not start PGP registration.");
    }
  });

  app.post("/api/auth/pgp/register", limiter, async (req: Request, res: Response) => {
    if (!isPgpRegistrationEnabled()) {
      return fail(res, 503, "PGP enrollment is not available yet. A public key alone does not prove identity. Registration stays disabled unless ENABLE_PGP_REGISTRATION=true.");
    }
    try {
      const challengeId = String(req.body?.challengeId ?? "");
      const signatureArmored = String(req.body?.signature ?? req.body?.signedMessage ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(challengeId) || signatureArmored.length < 100 || signatureArmored.length > 20000) {
        return fail(res, 400, "Registration requires a challenge ID and a detached OpenPGP signature.");
      }
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      const now = new Date();
      const [pending] = await db.select().from(pgpRegistrationChallenges).where(and(
        eq(pgpRegistrationChallenges.id, challengeId),
        isNull(pgpRegistrationChallenges.consumedAt),
        gt(pgpRegistrationChallenges.expiresAt, now),
      )).limit(1);
      if (!pending) return fail(res, 401, "Registration challenge expired or already used. Request a new one.");
      const verified = await verifySignedChallenge({
        publicKeyArmored: pending.publicKey,
        challenge: pending.challenge,
        proof: signatureArmored,
      });
      if (!verified) return fail(res, 401, "Signature verification failed.");
      const consumedAt = new Date();
      if (new Date(pending.expiresAt).getTime() <= consumedAt.getTime()) {
        return fail(res, 401, "Challenge expired during verification. Request a new one.");
      }
      const consumed = await db.update(pgpRegistrationChallenges).set({ consumedAt }).where(and(
        eq(pgpRegistrationChallenges.id, challengeId),
        isNull(pgpRegistrationChallenges.consumedAt),
        gt(pgpRegistrationChallenges.expiresAt, consumedAt),
      ));
      if (affectedRows(consumed) !== 1) return fail(res, 401, "Challenge was already consumed. Request a new one.");
      const openId = `pgp:${pending.fingerprint}`.slice(0, 64);
      await db.insert(users).values({
        openId,
        name: pending.username,
        username: pending.username,
        displayName: pending.username,
        loginMethod: "pgp",
        lastSignedIn: consumedAt,
      });
      const [user] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
      if (!user) return fail(res, 500, "Account could not be created.");
      await db.insert(pgpIdentities).values({
        userId: user.id,
        fingerprint: pending.fingerprint,
        publicKey: pending.publicKey,
      });
      await ensureAdminRoleForFingerprint(user.id, pending.fingerprint);
      try {
        const growth = await import("../growth-store");
        await growth.attachReferralOnRegister({
          userId: user.id,
          fingerprint: pending.fingerprint,
          handle: pending.username,
          ref: typeof req.body?.ref === "string" ? req.body.ref : null,
        });
      } catch {
        // Referral attachment is best-effort and must not block PGP registration.
      }
      try {
        const starter = await import("../starter-quest-store");
        await starter.noteStarterSignup(user.id);
      } catch {
        // Registration stays available if starter quests are not migrated yet.
      }
      await issueSession(req, res, user, pending.fingerprint);
    } catch (error) {
      console.warn("[PGP] Registration failed:", error instanceof Error ? error.message : "unknown");
      fail(res, 401, "Could not complete PGP registration. Sign the exact challenge text with the matching private key.");
    }
  });

  // Issue a short-lived, single-use challenge for the requested fingerprint.
  app.post("/api/auth/pgp/preview", limiter, async (req: Request, res: Response) => {
    try {
      const publicKey = String(req.body?.publicKey ?? "");
      const key = await readArmoredPublicKey(publicKey);
      const fingerprint = fingerprintOf(key);
      const db = await getDb();
      if (!db) {
        return res.json({ fingerprint, registered: false, username: null, handle: null });
      }
      const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.fingerprint, fingerprint), isNull(pgpIdentities.revokedAt))).limit(1);
      if (!identity) {
        return res.json({ fingerprint, registered: false, username: null, handle: null });
      }
      const [user] = await db.select().from(users).where(eq(users.id, identity.userId)).limit(1);
      const username = user?.username || user?.name || null;
      const antiPhishingPhrase = user ? await getAntiPhishingPhrase(user.id) : null;
      res.json({
        fingerprint,
        registered: true,
        username,
        handle: username ? `@${username}` : null,
        antiPhishingPhrase,
      });
    } catch (error) {
      fail(res, 400, error instanceof Error ? error.message : "Could not read that public key.");
    }
  });

  app.post("/api/auth/pgp/challenge", limiter, async (req: Request, res: Response) => {
    let fingerprint = normalizeFingerprint(String(req.body?.fingerprint ?? ""));
    if (!isValidFingerprint(fingerprint) && req.body?.publicKey) {
      try {
        const key = await readArmoredPublicKey(String(req.body.publicKey));
        fingerprint = fingerprintOf(key);
      } catch (error) {
        return fail(res, 400, error instanceof Error ? error.message : "Invalid PGP public key.");
      }
    }
    if (!isValidFingerprint(fingerprint)) return fail(res, 400, "Invalid PGP fingerprint.");
    const db = await getDb();
    if (!db) return fail(res, 503, "Identity database unavailable.");
    const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.fingerprint, fingerprint), isNull(pgpIdentities.revokedAt))).limit(1);
    if (!identity) return fail(res, 401, "Unable to issue a login challenge.");
    const challenge = `SKYCOIN4444 LOGIN\nFingerprint: ${fingerprint}\nNonce: ${randomBytes(32).toString("hex")}\nIssued: ${new Date().toISOString()}\nPurpose: Authenticate this account only.`;
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + challengeLifetimeMs);
    await db.insert(pgpLoginChallenges).values({ id, userId: identity.userId, challenge, expiresAt });
    res.json({ challengeId: id, challenge, expiresAt: expiresAt.toISOString(), algorithm: "OpenPGP detached signature" });
  });

  // Verify a detached signature, consume challenge, then issue the existing secure session cookie.
  app.post("/api/auth/pgp/verify", limiter, async (req: Request, res: Response) => {
    try {
      const challengeId = String(req.body?.challengeId ?? "");
      const signatureArmored = String(req.body?.signature ?? req.body?.signedMessage ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(challengeId) || signatureArmored.length < 100 || signatureArmored.length > 20000) return fail(res, 400, "Invalid challenge or signature.");
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      const now = new Date();
      const [challenge] = await db.select().from(pgpLoginChallenges).where(and(eq(pgpLoginChallenges.id, challengeId), isNull(pgpLoginChallenges.consumedAt), gt(pgpLoginChallenges.expiresAt, now))).limit(1);
      if (!challenge) return fail(res, 401, "Challenge expired or already used. Request a new one.");
      const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, challenge.userId), isNull(pgpIdentities.revokedAt))).limit(1);
      if (!identity) return fail(res, 401, "Identity is revoked or unavailable.");
      const verified = await verifySignedChallenge({
        publicKeyArmored: identity.publicKey,
        challenge: challenge.challenge,
        proof: signatureArmored,
      });
      if (!verified) return fail(res, 401, "Signature verification failed.");
      // Re-check expiry after cryptographic verification. Using the timestamp
      // captured before verification could accept a challenge that expired while
      // the signature was being checked. The conditional update also prevents
      // concurrent requests from consuming the same challenge more than once.
      const consumedAt = new Date();
      if (new Date(challenge.expiresAt).getTime() <= consumedAt.getTime()) {
        return fail(res, 401, "Challenge expired during verification. Request a new one.");
      }
      const consumed = await db.update(pgpLoginChallenges).set({ consumedAt }).where(and(eq(pgpLoginChallenges.id, challengeId), isNull(pgpLoginChallenges.consumedAt), gt(pgpLoginChallenges.expiresAt, consumedAt)));
      if (affectedRows(consumed) !== 1) return fail(res, 401, "Challenge was already consumed. Request a new one.");
      const [user] = await db.select().from(users).where(eq(users.id, identity.userId)).limit(1);
      if (!user) return fail(res, 401, "Account unavailable.");
      await ensureAdminRoleForFingerprint(user.id, identity.fingerprint);
      try {
        const growth = await import("../growth-store");
        await growth.ensureReferralProfile(user.id, identity.fingerprint, user.username || user.name);
      } catch {
        // Existing accounts still sign in if the referral profile table is unavailable.
      }
      await issueSession(req, res, user, identity.fingerprint);
    } catch (error) {
      console.warn("[PGP] Login verification failed:", error instanceof Error ? error.message : "unknown");
      fail(res, 401, "Could not verify signature. Check that you signed the exact challenge text.");
    }
  });

  // Revoke the caller's current PGP credential while authenticated. This is irreversible.
  app.post("/api/auth/pgp/revoke", async (req: Request, res: Response) => {
    try {
      const user = await sdk.authenticateRequest(req);
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      const result = await db.update(pgpIdentities).set({ revokedAt: new Date() }).where(and(eq(pgpIdentities.userId, user.id), isNull(pgpIdentities.revokedAt)));
      res.json({ success: true, revoked: affectedRows(result) > 0 });
    } catch {
      fail(res, 401, "Authentication required to revoke this key.");
    }
  });

  // Public guidance only — never returns private keys or pretends a public key proves identity.
  app.get("/api/auth/pgp/guidance", (_req: Request, res: Response) => {
    res.json({
      principles: [
        "A public key alone never proves identity. Proof-of-possession via a signed challenge is required.",
        "Private keys must stay on the user's device. The server stores only public keys.",
        "Registration stays off unless ENABLE_PGP_REGISTRATION=true. Production defaults keep it disabled.",
      ],
      recovery: "There is no server-side private-key recovery. Private keys are never stored by the server. If the account has a verified email, request /api/auth/pgp/recover/request, then enroll a new browser-generated key with the emailed token and a signed challenge. Keep offline backups of your private key.",
      rotation: "To rotate: authenticate, call /api/auth/pgp/revoke, then (once registration is enabled) enroll a new key. Old challenges become invalid after revocation.",
      session: "Successful verification issues an 8-hour session cookie. Log out to clear it immediately.",
      registrationEnabled: isPgpRegistrationEnabled(),
    });
  });
  app.post("/api/auth/pgp/logout", (req: Request, res: Response) => {
    const cookieOptions = getSessionCookieOptions(req);
    res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    res.json({ success: true });
  });

  app.post("/api/auth/pgp/decrypt/challenge", limiter, async (req: Request, res: Response) => {
    try {
      const purpose = req.body?.purpose === "register" ? "register" : "login";
      const issued = await issueDecryptChallenge({
        purpose,
        publicKey: String(req.body?.publicKey ?? ""),
        username: req.body?.username ? String(req.body.username) : undefined,
      });
      res.json({
        challengeId: issued.challengeId,
        encryptedMessage: issued.encryptedMessage,
        expiresAt: issued.expiresAt,
        fingerprint: issued.fingerprint,
        antiPhishingPhrase: issued.antiPhishingPhrase,
        method: issued.method,
        ttlSeconds: issued.ttlSeconds,
      });
    } catch (error) {
      const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 400;
      fail(res, status, error instanceof Error ? error.message : "Could not issue a decrypt-a-code challenge.");
    }
  });

  app.post("/api/auth/pgp/decrypt/verify", limiter, async (req: Request, res: Response) => {
    try {
      const challengeId = String(req.body?.challengeId ?? "");
      const code = String(req.body?.code ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(challengeId) || code.trim().length < 8 || code.length > 64) {
        return fail(res, 400, "Decrypt-a-code verification requires a challenge ID and the short decrypted code.");
      }
      const pending = await verifyDecryptChallenge({ challengeId, code });
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");

      if (pending.purpose === "register") {
        const settings = await getRuntimeSettings();
        if (!isPgpRegistrationEnabled() || !settings.registrationOpen) {
          return fail(res, 503, "PGP enrollment is not available yet.");
        }
        if (!pending.username) return fail(res, 400, "Registration challenge is missing a username.");
        const openId = `pgp:${pending.fingerprint}`.slice(0, 64);
        const consumedAt = new Date();
        await db.insert(users).values({
          openId,
          name: pending.username,
          username: pending.username,
          displayName: pending.username,
          loginMethod: "pgp",
          lastSignedIn: consumedAt,
        });
        const [user] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
        if (!user) return fail(res, 500, "Account could not be created.");
        await db.insert(pgpIdentities).values({
          userId: user.id,
          fingerprint: pending.fingerprint,
          publicKey: pending.publicKey,
        });
        await ensureAdminRoleForFingerprint(user.id, pending.fingerprint);
        try {
          const growth = await import("../growth-store");
          await growth.attachReferralOnRegister({
            userId: user.id,
            fingerprint: pending.fingerprint,
            handle: pending.username,
            ref: typeof req.body?.ref === "string" ? req.body.ref : null,
          });
        } catch {
          // Referral attachment is best-effort and must not block PGP registration.
        }
        try {
          const starter = await import("../starter-quest-store");
          await starter.noteStarterSignup(user.id);
        } catch {
          // Registration stays available if starter quests are not migrated yet.
        }
        await issueSession(req, res, user, pending.fingerprint);
        return;
      }

      const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.fingerprint, pending.fingerprint), isNull(pgpIdentities.revokedAt))).limit(1);
      if (!identity) return fail(res, 401, "Identity is revoked or unavailable.");
      const [user] = await db.select().from(users).where(eq(users.id, identity.userId)).limit(1);
      if (!user) return fail(res, 401, "Account unavailable.");
      if (user.suspendedAt) return fail(res, 403, "This account is suspended.");
      await ensureAdminRoleForFingerprint(user.id, identity.fingerprint);
      try {
        const growth = await import("../growth-store");
        await growth.ensureReferralProfile(user.id, identity.fingerprint, user.username || user.name);
      } catch {
        // Existing accounts still sign in if the referral profile table is unavailable.
      }
      await issueSession(req, res, user, identity.fingerprint);
    } catch (error) {
      const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 401;
      fail(res, status, error instanceof Error ? error.message : "Could not verify the decrypted code.");
    }
  });

  app.post("/api/auth/pgp/recover/request", limiter, async (req: Request, res: Response) => {
    const generic = { success: true, message: "If that email can receive mail, a recovery message is on the way." };
    try {
      if (!isEmailLoginEnabled() || !(isEmailProviderConfigured() || process.env.EMAIL_TEST_CAPTURE === "1" || process.env.NODE_ENV === "test")) {
        return fail(res, 503, "PGP recovery needs email login and a configured email provider.");
      }
      const email = normalizeEmail(req.body?.email);
      if (!email) return res.json(generic);
      const user = await findUserByEmail(email);
      if (!user) return res.json(generic);
      const token = await issueEmailToken({
        userId: user.id,
        emailNormalized: email,
        purpose: "pgp-recover",
        ttlMs: 30 * 60 * 1000,
      });
      await sendAuthEmail({
        to: email,
        subject: "SKYCOIN4444 PGP recovery",
        text: `Use this recovery token to enroll a new PGP key generated on your device: ${token}\nThe previous private key cannot be recovered. This token expires in 30 minutes.`,
      });
      res.json(generic);
    } catch (error) {
      fail(res, 400, error instanceof Error ? error.message : "Could not start PGP recovery.");
    }
  });

  app.post("/api/auth/pgp/recover/challenge", limiter, async (req: Request, res: Response) => {
    try {
      const publicKey = String(req.body?.publicKey ?? "");
      const key = await readArmoredPublicKey(publicKey);
      const fingerprint = fingerprintOf(key);
      const challenge = `SKYCOIN4444 RECOVER\nFingerprint: ${fingerprint}\nNonce: ${randomBytes(32).toString("hex")}\nIssued: ${new Date().toISOString()}\nPurpose: Enroll a replacement key after email recovery.`;
      const id = randomUUID();
      const expiresAt = new Date(Date.now() + challengeLifetimeMs);
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      await db.insert(pgpRegistrationChallenges).values({
        id,
        username: `recover_${fingerprint.slice(0, 12).toLowerCase()}`,
        fingerprint,
        publicKey,
        challenge,
        expiresAt,
      });
      res.json({ challengeId: id, challenge, fingerprint, expiresAt: expiresAt.toISOString() });
    } catch (error) {
      fail(res, 400, error instanceof Error ? error.message : "Could not start recovery challenge.");
    }
  });

  app.post("/api/auth/pgp/recover/complete", limiter, async (req: Request, res: Response) => {
    try {
      const email = normalizeEmail(req.body?.email);
      const token = String(req.body?.token ?? "");
      const challengeId = String(req.body?.challengeId ?? "");
      const signatureArmored = String(req.body?.signature ?? "");
      if (!email || token.length < 8) return fail(res, 400, "Recovery requires the account email and token.");
      const consumed = await consumeEmailToken({ emailNormalized: email, purpose: "pgp-recover", token });
      if (!consumed?.userId) return fail(res, 401, "Recovery token is invalid or expired.");
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      const now = new Date();
      const [pending] = await db.select().from(pgpRegistrationChallenges).where(and(
        eq(pgpRegistrationChallenges.id, challengeId),
        isNull(pgpRegistrationChallenges.consumedAt),
        gt(pgpRegistrationChallenges.expiresAt, now),
      )).limit(1);
      if (!pending) return fail(res, 401, "Recovery challenge expired or already used.");
      const verified = await verifySignedChallenge({
        publicKeyArmored: pending.publicKey,
        challenge: pending.challenge,
        proof: signatureArmored,
      });
      if (!verified) return fail(res, 401, "Signature verification failed.");
      const consumedAt = new Date();
      const consumedChallenge = await db.update(pgpRegistrationChallenges).set({ consumedAt }).where(and(
        eq(pgpRegistrationChallenges.id, challengeId),
        isNull(pgpRegistrationChallenges.consumedAt),
      ));
      if (affectedRows(consumedChallenge) !== 1) return fail(res, 401, "Challenge was already consumed.");
      const [taken] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.fingerprint, pending.fingerprint)).limit(1);
      if (taken && taken.userId !== consumed.userId) return fail(res, 409, "This PGP fingerprint is already registered.");
      const [existing] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.userId, consumed.userId)).limit(1);
      if (existing) {
        await db.update(pgpIdentities).set({
          fingerprint: pending.fingerprint,
          publicKey: pending.publicKey,
          revokedAt: null,
        }).where(eq(pgpIdentities.userId, consumed.userId));
      } else {
        await db.insert(pgpIdentities).values({
          userId: consumed.userId,
          fingerprint: pending.fingerprint,
          publicKey: pending.publicKey,
        });
      }
      const [user] = await db.select().from(users).where(eq(users.id, consumed.userId)).limit(1);
      if (!user) return fail(res, 401, "Account unavailable.");
      await issueSession(req, res, user, pending.fingerprint);
    } catch (error) {
      fail(res, 401, error instanceof Error ? error.message : "Could not complete PGP recovery.");
    }
  });
}
