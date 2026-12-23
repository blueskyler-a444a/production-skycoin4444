import type { Express, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import * as openpgp from "openpgp";
import { COOKIE_NAME } from "@shared/const";
import { getDb } from "../db";
import { pgpIdentities, pgpLoginChallenges } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { getSessionCookieOptions } from "./cookies";
import {
  isValidPgpFingerprint,
  isValidPgpVerifyPayload,
  normalizePgpFingerprint,
} from "./pgp-validate";

const challengeLifetimeMs = 5 * 60 * 1000;
const usernamePattern = /^[a-zA-Z0-9_]{3,32}$/;
const fingerprintOf = (key: Awaited<ReturnType<typeof openpgp.readKey>>) => key.getFingerprint().toUpperCase();

function fail(res: Response, status: number, error: string) { res.status(status).json({ error }); }

export function registerPgpAuthRoutes(app: Express) {
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false });

  // Registration remains unconditionally disabled until a complete signed
  // registration-challenge flow and browser-side proof-of-possession client
  // have been implemented and independently reviewed. An environment flag
  // must never be able to bypass this security boundary.
  app.post("/api/auth/pgp/register", limiter, (_req: Request, res: Response) => {
    return fail(res, 503, "PGP enrollment is not available yet. A public key alone does not prove identity. Registration will open only after a complete signed challenge proof-of-possession flow is implemented and independently reviewed.");
  });

  // Issue a short-lived, single-use challenge for the requested fingerprint.
  app.post("/api/auth/pgp/challenge", limiter, async (req: Request, res: Response) => {
    const fingerprint = normalizePgpFingerprint(req.body?.fingerprint);
    if (!isValidPgpFingerprint(fingerprint)) return fail(res, 400, "Invalid PGP fingerprint.");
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
      const signatureArmored = String(req.body?.signature ?? "");
      if (!isValidPgpVerifyPayload(challengeId, signatureArmored)) return fail(res, 400, "Invalid challenge or signature.");
      const db = await getDb();
      if (!db) return fail(res, 503, "Identity database unavailable.");
      const now = new Date();
      const [challenge] = await db.select().from(pgpLoginChallenges).where(and(eq(pgpLoginChallenges.id, challengeId), isNull(pgpLoginChallenges.consumedAt), gt(pgpLoginChallenges.expiresAt, now))).limit(1);
      if (!challenge) return fail(res, 401, "Challenge expired or already used. Request a new one.");
      const [identity] = await db.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, challenge.userId), isNull(pgpIdentities.revokedAt))).limit(1);
      if (!identity) return fail(res, 401, "Identity is revoked or unavailable.");
      const key = await openpgp.readKey({ armoredKey: identity.publicKey });
      const message = await openpgp.createMessage({ text: challenge.challenge });
      const signature = await openpgp.readSignature({ armoredSignature: signatureArmored });
      const verification = await openpgp.verify({ message, signature, verificationKeys: key });
      const valid = await Promise.all(verification.signatures.map(s => s.verified.then(() => true).catch(() => false)));
      if (!valid.some(Boolean)) return fail(res, 401, "Signature verification failed.");
      // Re-check expiry after cryptographic verification. Using the timestamp
      // captured before verification could accept a challenge that expired while
      // the signature was being checked. The conditional update also prevents
      // concurrent requests from consuming the same challenge more than once.
      const consumedAt = new Date();
      if (new Date(challenge.expiresAt).getTime() <= consumedAt.getTime()) {
        return fail(res, 401, "Challenge expired during verification. Request a new one.");
      }
      const consumed = await db.update(pgpLoginChallenges).set({ consumedAt }).where(and(eq(pgpLoginChallenges.id, challengeId), isNull(pgpLoginChallenges.consumedAt), gt(pgpLoginChallenges.expiresAt, consumedAt)));
      const affected = Number((consumed as any)?.[0]?.affectedRows ?? (consumed as any)?.rowsAffected ?? 0);
      if (affected !== 1) return fail(res, 401, "Challenge was already consumed. Request a new one.");
      const [user] = await db.select().from((await import("../../drizzle/schema")).users).where(eq((await import("../../drizzle/schema")).users.id, identity.userId)).limit(1);
      if (!user) return fail(res, 401, "Account unavailable.");
      const token = await sdk.createSessionToken(user.openId, { name: user.name || user.openId, expiresInMs: 8 * 60 * 60 * 1000 });
      res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(req), maxAge: 8 * 60 * 60 * 1000, sameSite: "lax" });
      res.json({ success: true, username: user.name, fingerprint: identity.fingerprint, expiresInSeconds: 28800 });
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
      const affected = Number((result as any)?.[0]?.affectedRows ?? (result as any)?.rowsAffected ?? 0);
      res.json({ success: true, revoked: affected > 0 });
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
        "Registration remains disabled until a complete signed challenge flow is independently reviewed.",
      ],
      recovery: "There is no server-side private-key recovery. If you lose your private key, you must revoke the identity while still authenticated and register a new key later. Keep offline backups of your private key under your control.",
      rotation: "To rotate: authenticate, call /api/auth/pgp/revoke, then (once registration is enabled) enroll a new key. Old challenges become invalid after revocation.",
      session: "Successful verification issues an 8-hour session cookie. Log out to clear it immediately.",
    });
  });
  app.post("/api/auth/pgp/logout", (req: Request, res: Response) => {
    const cookieOptions = getSessionCookieOptions(req);
    res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    res.json({ success: true });
  });
}
