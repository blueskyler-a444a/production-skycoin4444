import { createServer } from "node:http";
import express from "express";
import * as openpgp from "openpgp";
import { afterEach, describe, expect, it } from "vitest";
import { registerPgpAuthRoutes } from "./_core/pgp-auth";
import { registerEmailAuthRoutes } from "./_core/email-auth";
import { csrfOriginGuard } from "./_core/csrf-origin";
import { apiErrorBody, codeFromTrpc } from "@shared/api-error";
import { signChallengeForTests } from "./_core/pgp-crypto";
import { peekCapturedEmail, resetCapturedEmail } from "./email-provider";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

const originalPgp = process.env.ENABLE_PGP_REGISTRATION;
const originalEmail = process.env.ENABLE_EMAIL_LOGIN;
const originalCapture = process.env.EMAIL_TEST_CAPTURE;
const originalJwt = process.env.JWT_SECRET;

async function withApp(run: (base: string) => Promise<void>) {
  const app = express();
  app.use(express.json());
  app.use(csrfOriginGuard);
  registerPgpAuthRoutes(app);
  registerEmailAuthRoutes(app);
  app.get("/healthz", (_req, res) => res.json({ status: "ok" }));
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

async function makeKeypair() {
  return openpgp.generateKey({
    type: "ecc",
    curve: "nistP256",
    userIDs: [{ name: "sprint104" }],
    format: "armored",
  });
}

describe("sprint 104 foundation", () => {
  afterEach(() => {
    process.env.ENABLE_PGP_REGISTRATION = originalPgp;
    process.env.ENABLE_EMAIL_LOGIN = originalEmail;
    process.env.EMAIL_TEST_CAPTURE = originalCapture;
    process.env.JWT_SECRET = originalJwt;
    resetCapturedEmail();
  });

  it("exposes a consistent API error shape", () => {
    expect(apiErrorBody("BAD_REQUEST", "Invalid PGP fingerprint.")).toEqual({
      error: "Invalid PGP fingerprint.",
      code: "BAD_REQUEST",
    });
    expect(codeFromTrpc("UNAUTHORIZED")).toBe("UNAUTHORIZED");
  });

  it("registers and logs in with a generated key over signed challenges", async () => {
    const db = await getDb();
    if (db) await db.execute(sql`DELETE FROM rate_limit_windows`);
    process.env.ENABLE_PGP_REGISTRATION = "true";
    process.env.JWT_SECRET = process.env.JWT_SECRET || "sprint104-test-secret-sprint104-test-secret";
    const keys = await makeKeypair();
    const username = `s104_${Date.now().toString(36)}`;
    await withApp(async (base) => {
      const challengeRes = await fetch(`${base}/api/auth/pgp/register/challenge`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, publicKey: keys.publicKey }),
      });
      expect(challengeRes.status).toBe(200);
      const challengeBody = await challengeRes.json() as { challengeId: string; challenge: string };
      expect(challengeBody.challenge).toContain("SKYCOIN4444 REGISTER");
      const signature = await signChallengeForTests({ privateKeyArmored: keys.privateKey, challenge: challengeBody.challenge });
      const registerRes = await fetch(`${base}/api/auth/pgp/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId: challengeBody.challengeId, signature }),
      });
      expect(registerRes.status).toBe(200);
      const cookie = registerRes.headers.get("set-cookie") || "";
      expect(cookie).toContain("app_session_id");
      const registered = await registerRes.json() as { fingerprint: string };
      expect(JSON.stringify(registered)).not.toMatch(/PRIVATE KEY/);

      const loginChallenge = await fetch(`${base}/api/auth/pgp/challenge`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fingerprint: registered.fingerprint }),
      });
      expect(loginChallenge.status).toBe(200);
      const loginBody = await loginChallenge.json() as { challengeId: string; challenge: string };
      const loginSig = await signChallengeForTests({ privateKeyArmored: keys.privateKey, challenge: loginBody.challenge });
      const verify = await fetch(`${base}/api/auth/pgp/verify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId: loginBody.challengeId, signature: loginSig }),
      });
      expect(verify.status).toBe(200);
    });
  });

  it("recovers a PGP account with email token and a new browser-generated key", async () => {
    const db = await getDb();
    if (db) await db.execute(sql`DELETE FROM rate_limit_windows`);
    process.env.ENABLE_PGP_REGISTRATION = "true";
    process.env.ENABLE_EMAIL_LOGIN = "true";
    process.env.EMAIL_TEST_CAPTURE = "1";
    process.env.JWT_SECRET = process.env.JWT_SECRET || "sprint104-test-secret-sprint104-test-secret";
    const first = await makeKeypair();
    const second = await makeKeypair();
    const username = `s104r_${Date.now().toString(36)}`;
    const email = `${username}@example.com`;
    await withApp(async (base) => {
      const challengeRes = await fetch(`${base}/api/auth/pgp/register/challenge`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, publicKey: first.publicKey }),
      });
      const challengeBody = await challengeRes.json() as { challengeId: string; challenge: string };
      const signature = await signChallengeForTests({ privateKeyArmored: first.privateKey, challenge: challengeBody.challenge });
      const registerRes = await fetch(`${base}/api/auth/pgp/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId: challengeBody.challengeId, signature }),
      });
      expect(registerRes.status).toBe(200);
      const db = await getDb();
      if (!db) throw new Error("DATABASE_URL required");
      await db.update(users).set({ email, emailNormalized: email }).where(eq(users.username, username));

      const recoverReq = await fetch(`${base}/api/auth/pgp/recover/request`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      expect(recoverReq.status).toBe(200);
      const captured = peekCapturedEmail().at(-1);
      expect(captured?.text).toMatch(/recovery token/i);
      const token = captured!.text.split(": ").at(-1)!.split("\n")[0]!.trim();

      const recoverChallenge = await fetch(`${base}/api/auth/pgp/recover/challenge`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ publicKey: second.publicKey }),
      });
      const recoverBody = await recoverChallenge.json() as { challengeId: string; challenge: string };
      const recoverSig = await signChallengeForTests({ privateKeyArmored: second.privateKey, challenge: recoverBody.challenge });
      const complete = await fetch(`${base}/api/auth/pgp/recover/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          token,
          challengeId: recoverBody.challengeId,
          signature: recoverSig,
        }),
      });
      expect(complete.status).toBe(200);
    });
  });
});
