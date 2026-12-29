import type { Express, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { COOKIE_NAME } from "@shared/const";
import { sdk } from "./sdk";
import { getSessionCookieOptions } from "./cookies";
import { isAllowedOrigin } from "./canonical-origin";
import { isEmailLoginEnabled, isEmailProviderConfigured } from "./email-flag";
import { isPgpRegistrationEnabled } from "./pgp-flag";
import { normalizeEmail, passwordPolicyError } from "./password";
import { sendAuthEmail } from "../email-provider";
import {
  attachEmailToUser,
  attachPgpIdentity,
  checkPassword,
  clearAccountFailures,
  consumeEmailToken,
  createEmailUser,
  findUserByEmail,
  findUserById,
  findUserByOpenId,
  fingerprintTaken,
  isAccountLocked,
  issueEmailToken,
  markEmailVerified,
  recordAccountFailure,
  setUserPassword,
  touchLastSignedIn,
  userHasPgpIdentity,
  usernameTaken,
} from "../email-auth-store";
import { issueDecryptChallenge, verifyDecryptChallenge } from "../pgp-decrypt-store";
import { fingerprintOf, readArmoredPublicKey } from "./pgp-crypto";
import { ensureAdminRoleForFingerprint } from "../founder-admin-bootstrap";
import { mysqlRateLimitStore } from "./rate-limit-store";
import { consumeTotpChallenge, createTotpChallenge, isTotpEnabled } from "../ecosystem-store";

const sessionTtlMs = 8 * 60 * 60 * 1000;
const GENERIC_SIGNIN = "Unable to sign in with those credentials.";
const GENERIC_SIGNUP = "Unable to create an account with those details.";
const GENERIC_RESET = "If that email can receive mail, a reset message is on the way.";
const PGP_PASSWORD_SETUP = "This email is on a PGP account without a password. Use the PGP tab to sign in, then add email login in Settings. You can also request a one-time code.";
const ADMIN_PGP_ONLY = "Admin accounts sign in with PGP only. Use the PGP tab.";
const usernamePattern = /^[a-zA-Z0-9_]{3,32}$/;

function fail(res: Response, status: number, error: string) {
  const code = status === 400 ? "BAD_REQUEST" : status === 401 ? "UNAUTHORIZED" : status === 403 ? "FORBIDDEN" : status === 409 ? "CONFLICT" : status === 429 ? "RATE_LIMITED" : status === 503 ? "UNAVAILABLE" : "INTERNAL";
  res.status(status).json({ error, code });
}

function clientIp(req: Request) {
  return String(req.ip || req.socket.remoteAddress || "unknown");
}

function csrfRejected(req: Request): boolean {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  if (origin) return !isAllowedOrigin(origin);
  const referer = typeof req.headers.referer === "string" ? req.headers.referer : undefined;
  if (!referer) return false;
  try {
    return !isAllowedOrigin(new URL(referer).origin);
  } catch {
    return true;
  }
}

function requireEmailLogin(res: Response): boolean {
  if (isEmailLoginEnabled()) return true;
  fail(res, 503, "Email login is disabled. Set ENABLE_EMAIL_LOGIN=true after review.");
  return false;
}

function requireEmailProvider(res: Response): boolean {
  if (isEmailProviderConfigured() || process.env.EMAIL_TEST_CAPTURE === "1" || process.env.NODE_ENV === "test") {
    return true;
  }
  fail(res, 503, "Email delivery is not configured.");
  return false;
}

async function issueSession(req: Request, res: Response, user: { openId: string; name: string | null; username: string | null }) {
  const token = await sdk.createSessionToken(user.openId, {
    name: user.name || user.username || user.openId,
    expiresInMs: sessionTtlMs,
  });
  res.cookie(COOKIE_NAME, token, {
    ...getSessionCookieOptions(req),
    maxAge: sessionTtlMs,
    sameSite: "lax",
  });
  res.json({
    success: true,
    username: user.username || user.name,
    expiresInSeconds: 28800,
  });
}

function publicOrigin(req: Request) {
  return String(process.env.PUBLIC_URL || process.env.CANONICAL_ORIGIN || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
}

async function maybeSendVerification(userId: number, email: string) {
  if (!isEmailProviderConfigured() && process.env.EMAIL_TEST_CAPTURE !== "1" && process.env.NODE_ENV !== "test") return;
  const token = await issueEmailToken({
    userId,
    emailNormalized: email,
    purpose: "verify",
    ttlMs: 24 * 60 * 60 * 1000,
  });
  await sendAuthEmail({
    to: email,
    subject: "Verify your SKYCOIN4444 email",
    text: `Verify your email by opening this link or pasting the token on /login:\n\n${token}\n\nThis token expires in 24 hours.`,
  });
}

function handleFromEmail(email: string) {
  const local = email.split("@")[0]?.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24) || "user";
  const base = local.length >= 3 ? local : `user${local}`;
  return base.slice(0, 32);
}

export function registerEmailAuthRoutes(app: Express) {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many email auth attempts.", code: "RATE_LIMITED" },
    keyGenerator: (req) => clientIp(req),
    store: mysqlRateLimitStore("email"),
  });

  app.get("/api/auth/status", (_req: Request, res: Response) => {
    const emailLoginEnabled = isEmailLoginEnabled();
    const emailProviderConfigured = isEmailProviderConfigured();
    res.json({
      emailLoginEnabled,
      pgpLoginAvailable: true,
      pgpRegistrationEnabled: isPgpRegistrationEnabled(),
      emailProviderConfigured,
      emailVerificationEnabled: emailLoginEnabled && emailProviderConfigured,
      passwordResetEnabled: emailLoginEnabled && emailProviderConfigured,
      magicLinkEnabled: emailLoginEnabled && emailProviderConfigured,
      methods: emailLoginEnabled ? ["email", "pgp"] : ["pgp"],
    });
  });

  app.post("/api/auth/email/register", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res)) return;
    try {
      const email = normalizeEmail(req.body?.email);
      const password = String(req.body?.password ?? "");
      const requestedUsername = String(req.body?.username ?? "").trim();
      const policy = passwordPolicyError(password);
      if (!email || policy) return fail(res, 400, policy || "Enter a valid email address.");
      if (await isAccountLocked(`signup:${email}`)) return fail(res, 429, "Too many email auth attempts.");
      const existing = await findUserByEmail(email);
      if (existing) {
        await recordAccountFailure(`signup:${email}`);
        return fail(res, 400, GENERIC_SIGNUP);
      }
      let username = requestedUsername || handleFromEmail(email);
      if (!usernamePattern.test(username)) username = `user${Date.now().toString().slice(-6)}`;
      if (await usernameTaken(username)) username = `${username.slice(0, 24)}${Math.floor(Math.random() * 900 + 100)}`;
      const user = await createEmailUser({ emailNormalized: email, password, username });
      if (user.role !== "user") {
        return fail(res, 500, GENERIC_SIGNUP);
      }
      await maybeSendVerification(user.id, email);
      try {
        const starter = await import("../starter-quest-store");
        await starter.noteStarterSignup(user.id);
      } catch {
        // Email registration stays available if starter quests are not migrated yet.
      }
      await issueSession(req, res, user);
    } catch {
      fail(res, 400, GENERIC_SIGNUP);
    }
  });

  app.post("/api/auth/email/login", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res)) return;
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? "");
    if (!email || !password) return fail(res, 401, GENERIC_SIGNIN);
    const accountKey = `login:${email}`;
    if (await isAccountLocked(accountKey)) return fail(res, 429, "Too many email auth attempts.");
    const user = await findUserByEmail(email);
    if (user?.role === "admin") {
      return fail(res, 403, ADMIN_PGP_ONLY);
    }
    if (user && !user.passwordHash) {
      return fail(res, 401, PGP_PASSWORD_SETUP);
    }
    const matched = await checkPassword(user, password);
    if (!user || !matched || !user.passwordHash) {
      await recordAccountFailure(accountKey);
      return fail(res, 401, GENERIC_SIGNIN);
    }
    if (user.suspendedAt) return fail(res, 403, "This account is suspended.");
    await clearAccountFailures(accountKey);
    if (await isTotpEnabled(user.id)) {
      const challengeId = await createTotpChallenge(user.id);
      return res.json({ success: false, requiresTotp: true, challengeId });
    }
    await touchLastSignedIn(user.id);
    await issueSession(req, res, user);
  });

  app.post("/api/auth/email/totp", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res)) return;
    const challengeId = String(req.body?.challengeId ?? "");
    const code = String(req.body?.code ?? "");
    if (!challengeId || !/^\d{6}$/.test(code)) return fail(res, 401, "Enter the 6-digit authenticator code.");
    const userId = await consumeTotpChallenge(challengeId, code);
    if (!userId) return fail(res, 401, "That authenticator code is not valid.");
    const user = await findUserById(userId);
    if (!user || user.suspendedAt) return fail(res, 401, GENERIC_SIGNIN);
    await touchLastSignedIn(user.id);
    await issueSession(req, res, user);
  });

  app.post("/api/auth/email/verify/request", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res) || !requireEmailProvider(res)) return;
    try {
      const sessionUser = await sdk.authenticateRequest(req);
      const user = await findUserByOpenId(sessionUser.openId);
      if (!user?.emailNormalized) return fail(res, 400, "Add an email to this account first.");
      await maybeSendVerification(user.id, user.emailNormalized);
      res.json({ success: true });
    } catch {
      fail(res, 401, "Authentication required.");
    }
  });

  app.post("/api/auth/email/verify", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res) || !requireEmailProvider(res)) return;
    const email = normalizeEmail(req.body?.email);
    const token = String(req.body?.token ?? "");
    if (!email || token.length < 6) return fail(res, 400, "Verification failed.");
    const consumed = await consumeEmailToken({ emailNormalized: email, purpose: "verify", token });
    if (!consumed?.userId) return fail(res, 400, "Verification failed.");
    await markEmailVerified(consumed.userId);
    res.json({ success: true });
  });

  app.post("/api/auth/email/reset/request", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res) || !requireEmailProvider(res)) return;
    const email = normalizeEmail(req.body?.email);
    if (email) {
      const user = await findUserByEmail(email);
      if (user && user.role !== "admin") {
        const token = await issueEmailToken({
          userId: user.id,
          emailNormalized: email,
          purpose: "reset",
          ttlMs: 60 * 60 * 1000,
        });
        await sendAuthEmail({
          to: email,
          subject: "Reset your SKYCOIN4444 password",
          text: `Reset your password with this token on /login:\n\n${token}\n\nThis token expires in 1 hour.`,
        });
      }
    }
    res.json({ success: true, message: GENERIC_RESET });
  });

  app.post("/api/auth/email/reset/confirm", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res) || !requireEmailProvider(res)) return;
    const email = normalizeEmail(req.body?.email);
    const token = String(req.body?.token ?? "");
    const password = String(req.body?.password ?? "");
    const policy = passwordPolicyError(password);
    if (!email || token.length < 6 || policy) return fail(res, 400, policy || "Password reset failed.");
    const consumed = await consumeEmailToken({ emailNormalized: email, purpose: "reset", token });
    if (!consumed?.userId) return fail(res, 400, "Password reset failed.");
    const resetUser = await findUserById(consumed.userId);
    if (!resetUser || resetUser.role === "admin") return fail(res, 400, "Password reset failed.");
    await setUserPassword(consumed.userId, password);
    await clearAccountFailures(`login:${email}`);
    res.json({ success: true });
  });

  app.post("/api/auth/email/magic/request", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res) || !requireEmailProvider(res)) return;
    const email = normalizeEmail(req.body?.email);
    if (email) {
      const user = await findUserByEmail(email);
      if (user && user.role !== "admin") {
        const token = await issueEmailToken({
          userId: user.id,
          emailNormalized: email,
          purpose: "magic",
          ttlMs: 15 * 60 * 1000,
        });
        const otp = await issueEmailToken({
          userId: user.id,
          emailNormalized: email,
          purpose: "otp",
          ttlMs: 10 * 60 * 1000,
          numeric: true,
        });
        await sendAuthEmail({
          to: email,
          subject: "Your SKYCOIN4444 sign-in code",
          text: `One-time code: ${otp}\nMagic link: ${publicOrigin(req)}/login?email=${encodeURIComponent(email)}&magic=${token}\nThese expire shortly.`,
        });
      }
    }
    res.json({ success: true, message: "If that email can receive mail, a sign-in code is on the way." });
  });

  app.post("/api/auth/email/magic/consume", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res) || !requireEmailProvider(res)) return;
    const email = normalizeEmail(req.body?.email);
    const token = String(req.body?.token ?? req.body?.code ?? "");
    if (!email || token.length < 6) return fail(res, 401, GENERIC_SIGNIN);
    const purpose = /^\d{6}$/.test(token) ? "otp" : "magic";
    const consumed = await consumeEmailToken({ emailNormalized: email, purpose, token });
    if (!consumed?.userId) return fail(res, 401, GENERIC_SIGNIN);
    const user = await findUserById(consumed.userId);
    if (!user || user.suspendedAt) return fail(res, 401, GENERIC_SIGNIN);
    if (user.role === "admin") return fail(res, 403, ADMIN_PGP_ONLY);
    if (await isTotpEnabled(user.id)) {
      const challengeId = await createTotpChallenge(user.id);
      return res.json({ success: false, requiresTotp: true, challengeId });
    }
    await touchLastSignedIn(user.id);
    await issueSession(req, res, user);
  });

  app.post("/api/auth/email/link", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    if (!requireEmailLogin(res)) return;
    try {
      const sessionUser = await sdk.authenticateRequest(req);
      const user = await findUserByOpenId(sessionUser.openId);
      if (!user) return fail(res, 401, "Authentication required.");
      const email = normalizeEmail(req.body?.email);
      const password = String(req.body?.password ?? "");
      const policy = passwordPolicyError(password);
      if (!email || policy) return fail(res, 400, policy || "Enter a valid email address.");
      const existing = await findUserByEmail(email);
      if (existing && existing.id !== user.id) return fail(res, 400, GENERIC_SIGNUP);
      const updated = await attachEmailToUser(user.id, email, password);
      if (!updated) return fail(res, 400, GENERIC_SIGNUP);
      await maybeSendVerification(user.id, email);
      res.json({ success: true, email });
    } catch {
      fail(res, 401, "Authentication required.");
    }
  });

  app.post("/api/auth/email/pgp/challenge", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    try {
      const sessionUser = await sdk.authenticateRequest(req);
      const user = await findUserByOpenId(sessionUser.openId);
      if (!user) return fail(res, 401, "Authentication required.");
      if (await userHasPgpIdentity(user.id)) return fail(res, 409, "This account already has a PGP key.");
      const issued = await issueDecryptChallenge({
        purpose: "link",
        publicKey: String(req.body?.publicKey ?? ""),
        username: user.username || undefined,
        userId: user.id,
      });
      res.json({
        challengeId: issued.challengeId,
        encryptedMessage: issued.encryptedMessage,
        expiresAt: issued.expiresAt,
        fingerprint: issued.fingerprint,
        method: issued.method,
      });
    } catch (error) {
      const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 400;
      fail(res, status, error instanceof Error ? error.message : "Could not start PGP linking.");
    }
  });

  app.post("/api/auth/email/pgp/verify", limiter, async (req: Request, res: Response) => {
    if (csrfRejected(req)) return fail(res, 403, "Request origin is not allowed.");
    try {
      const sessionUser = await sdk.authenticateRequest(req);
      const user = await findUserByOpenId(sessionUser.openId);
      if (!user) return fail(res, 401, "Authentication required.");
      const pending = await verifyDecryptChallenge({
        challengeId: String(req.body?.challengeId ?? ""),
        code: String(req.body?.code ?? ""),
      });
      if (pending.purpose !== "link" || pending.userId !== user.id) {
        return fail(res, 401, "Could not verify the decrypted code.");
      }
      if (await fingerprintTaken(pending.fingerprint)) {
        return fail(res, 409, "This PGP fingerprint is already registered.");
      }
      const key = await readArmoredPublicKey(pending.publicKey);
      const fingerprint = fingerprintOf(key);
      await attachPgpIdentity(user.id, fingerprint, pending.publicKey);
      await ensureAdminRoleForFingerprint(user.id, fingerprint);
      res.json({ success: true, fingerprint });
    } catch (error) {
      const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 401;
      fail(res, status, error instanceof Error ? error.message : "Could not link that PGP key.");
    }
  });

  app.get("/api/auth/email/account", async (req: Request, res: Response) => {
    try {
      const sessionUser = await sdk.authenticateRequest(req);
      const user = await findUserByOpenId(sessionUser.openId);
      if (!user) return fail(res, 401, "Authentication required.");
      res.json({
        email: user.emailNormalized || user.email,
        emailVerified: Boolean(user.emailVerifiedAt),
        hasPassword: Boolean(user.passwordHash),
        hasPgp: await userHasPgpIdentity(user.id),
        loginMethod: user.loginMethod,
        role: user.role,
      });
    } catch {
      fail(res, 401, "Authentication required.");
    }
  });
}
