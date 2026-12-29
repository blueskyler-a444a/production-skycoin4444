import { createServer } from "node:http";
import express from "express";
import * as openpgp from "openpgp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  LEGACY_AUTH_GONE_BODY,
  LEGACY_AUTH_GONE_PATHS,
  PGP_ONLY_AUTH_MESSAGE,
  registerOAuthRoutes,
} from "./_core/oauth";
import { registerPgpAuthRoutes } from "./_core/pgp-auth";
import {
  isValidPgpChallengeId,
  isValidPgpFingerprint,
  isValidPgpSignatureArmor,
  isValidPgpVerifyPayload,
  normalizePgpFingerprint,
} from "./_core/pgp-validate";

async function withApp(
  setup: (app: express.Express) => void,
  run: (base: string) => Promise<void>,
) {
  const app = express();
  app.use(express.json());
  setup(app);
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

const validFingerprints = [
  "A".repeat(40),
  "B".repeat(41),
  "C".repeat(48),
  "D".repeat(56),
  "E".repeat(63),
  "F".repeat(64),
  "0123456789ABCDEF0123456789ABCDEF01234567",
  "abcdef0123456789abcdef0123456789abcdef01",
  "ABCD EF01 2345 6789 ABCD EF01 2345 6789 ABCD EF01",
  "  " + "A1B2C3D4E5".repeat(4) + "  ",
];

const invalidFingerprints = [
  "",
  "   ",
  "A".repeat(39),
  "A".repeat(65),
  "G".repeat(40),
  "Z".repeat(40),
  "0123456789ABCDEF0123456789ABCDEF0123456G",
  "not-a-fingerprint",
  "-----BEGIN PGP PUBLIC KEY BLOCK-----",
  "1234",
  null,
  undefined,
  12345,
  "ABCDEF0123456789ABCDEF0123456789ABCDEF0!",
];

const validChallengeIds = [
  "123e4567-e89b-12d3-a456-426614174000",
  "00000000-0000-0000-0000-000000000000",
  "FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF",
  "abcdef01-2345-6789-abcd-ef0123456789",
];

const invalidChallengeIds = [
  "",
  "not-a-uuid",
  "123e4567-e89b-12d3-a456-42661417400",
  "123e4567-e89b-12d3-a456-4266141740000",
  "123e4567e89b12d3a456426614174000",
  "zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz",
  null,
  undefined,
];

describe("PGP fingerprint, challenge, and signature validators", () => {
  it.each(validFingerprints)("accepts fingerprint %s", (fingerprint) => {
    expect(isValidPgpFingerprint(fingerprint)).toBe(true);
    expect(normalizePgpFingerprint(fingerprint)).toMatch(/^[A-F0-9]{40,64}$/);
  });

  it.each(invalidFingerprints)("rejects fingerprint %#", (fingerprint) => {
    expect(isValidPgpFingerprint(fingerprint)).toBe(false);
  });

  it.each(validChallengeIds)("accepts challenge id %s", (challengeId) => {
    expect(isValidPgpChallengeId(challengeId)).toBe(true);
  });

  it.each(invalidChallengeIds)("rejects challenge id %#", (challengeId) => {
    expect(isValidPgpChallengeId(challengeId)).toBe(false);
  });

  it.each([
    ["x".repeat(99), false],
    ["x".repeat(100), true],
    ["x".repeat(101), true],
    ["x".repeat(20000), true],
    ["x".repeat(20001), false],
    ["", false],
    [null, false],
  ] as const)("signature length %# is accepted=%s", (signature, accepted) => {
    expect(isValidPgpSignatureArmor(signature)).toBe(accepted);
  });

  it.each([
    ["123e4567-e89b-12d3-a456-426614174000", "s".repeat(120), true],
    ["bad-id", "s".repeat(120), false],
    ["123e4567-e89b-12d3-a456-426614174000", "short", false],
    ["123e4567-e89b-12d3-a456-426614174000", "s".repeat(20001), false],
  ] as const)("verify payload %# accepted=%s", (challengeId, signature, accepted) => {
    expect(isValidPgpVerifyPayload(challengeId, signature)).toBe(accepted);
  });
});

describe("legacy OAuth and password login return HTTP 410", () => {
  it.each(LEGACY_AUTH_GONE_PATHS)("GET %s is gone", async (path) => {
    await withApp(registerOAuthRoutes, async (base) => {
      const response = await fetch(`${base}${path}`);
      const body = await response.json();
      expect(response.status).toBe(410);
      expect(body).toEqual(LEGACY_AUTH_GONE_BODY);
      expect(body.error).toBe(PGP_ONLY_AUTH_MESSAGE);
      expect(JSON.stringify(body)).not.toMatch(/JWT_SECRET|DATABASE_URL|stack/i);
    });
  });

  it.each(LEGACY_AUTH_GONE_PATHS)("POST %s is gone", async (path) => {
    await withApp(registerOAuthRoutes, async (base) => {
      const response = await fetch(`${base}${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "person@example.com", password: "password1" }),
      });
      expect(response.status).toBe(410);
      expect(await response.json()).toEqual(LEGACY_AUTH_GONE_BODY);
    });
  });

  it("does not exchange an OAuth code even when code and state are present", async () => {
    await withApp(registerOAuthRoutes, async (base) => {
      const response = await fetch(`${base}/api/oauth/callback?code=abc&state=def`);
      expect(response.status).toBe(410);
      expect(await response.json()).toMatchObject({ method: "pgp-signed-challenge", login: "/login" });
    });
  });
});

describe("PGP HTTP validation and fail-closed registration", () => {
  it("keeps registration disabled even when a public key is supplied", async () => {
    await withApp(registerPgpAuthRoutes, async (base) => {
      const response = await fetch(`${base}/api/auth/pgp/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: "sprint65", publicKey: "-----BEGIN PGP PUBLIC KEY BLOCK-----" }),
      });
      const body = await response.json();
      expect(response.status).toBe(503);
      expect(body.error).toMatch(/public key alone does not prove identity/i);
    });
  });

  it.each(invalidFingerprints.filter((value) => value !== null && value !== undefined))(
    "rejects challenge fingerprint %#",
    async (fingerprint) => {
      await withApp(registerPgpAuthRoutes, async (base) => {
        const response = await fetch(`${base}/api/auth/pgp/challenge`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ fingerprint }),
        });
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ error: "Invalid PGP fingerprint.", code: "BAD_REQUEST" });
      });
    },
  );

  it.each([
    {},
    { challengeId: "bad", signature: "x".repeat(120) },
    { challengeId: "123e4567-e89b-12d3-a456-426614174000", signature: "short" },
    { challengeId: "123e4567-e89b-12d3-a456-426614174000" },
    { signature: "x".repeat(120) },
  ])("rejects malformed verify payload %#", async (payload) => {
    await withApp(registerPgpAuthRoutes, async (base) => {
      const response = await fetch(`${base}/api/auth/pgp/verify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "Invalid challenge or signature.", code: "BAD_REQUEST" });
    });
  });

  it("publishes guidance without claiming a public key proves identity", async () => {
    await withApp(registerPgpAuthRoutes, async (base) => {
      const response = await fetch(`${base}/api/auth/pgp/guidance`);
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.principles.join(" ")).toMatch(/public key alone never proves identity/i);
      expect(body.recovery).toMatch(/no server-side private-key recovery/i);
      expect(JSON.stringify(body)).not.toMatch(/BEGIN PGP PRIVATE KEY/i);
    });
  });

  it("requires authentication before key revocation", async () => {
    await withApp(registerPgpAuthRoutes, async (base) => {
      const response = await fetch(`${base}/api/auth/pgp/revoke`, { method: "POST" });
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "Authentication required to revoke this key.", code: "UNAUTHORIZED" });
    });
  });

  it("clears the session cookie on logout", async () => {
    await withApp(registerPgpAuthRoutes, async (base) => {
      const response = await fetch(`${base}/api/auth/pgp/logout`, { method: "POST" });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ success: true });
      expect(response.headers.get("set-cookie") || "").toMatch(/app_session_id=/);
    });
  });
});

describe("OpenPGP detached signatures over the exact challenge text", () => {
  let privateKey: openpgp.PrivateKey;
  let publicKey: openpgp.PublicKey;
  let otherPrivateKey: openpgp.PrivateKey;

  beforeAll(async () => {
    const generated = await openpgp.generateKey({
      type: "ecc",
      userIDs: [{ name: "Sprint 65", email: "sprint65@example.test" }],
      format: "object",
    });
    privateKey = generated.privateKey;
    publicKey = generated.publicKey;
    const other = await openpgp.generateKey({
      type: "ecc",
      userIDs: [{ name: "Sprint 65 Other", email: "sprint65-other@example.test" }],
      format: "object",
    });
    otherPrivateKey = other.privateKey;
  }, 30_000);

  afterAll(() => {
    privateKey = undefined as unknown as openpgp.PrivateKey;
  });

  async function sign(text: string, key = privateKey) {
    const message = await openpgp.createMessage({ text });
    return openpgp.sign({ message, signingKeys: key, detached: true, format: "armored" });
  }

  async function verify(text: string, signatureArmored: string, key = publicKey) {
    const message = await openpgp.createMessage({ text });
    const signature = await openpgp.readSignature({ armoredSignature: signatureArmored });
    const verification = await openpgp.verify({ message, signature, verificationKeys: key });
    const results = await Promise.all(
      verification.signatures.map((item) => item.verified.then(() => true).catch(() => false)),
    );
    return results.some(Boolean);
  }

  it("accepts a detached signature over the exact challenge", async () => {
    const challenge = "SKYCOIN4444 LOGIN\nFingerprint: TEST\nNonce: abc\nPurpose: Authenticate this account only.";
    const signature = await sign(challenge);
    expect(signature.length).toBeGreaterThanOrEqual(100);
    await expect(verify(challenge, signature)).resolves.toBe(true);
  });

  it("rejects a signature over a different challenge", async () => {
    const signature = await sign("SKYCOIN4444 LOGIN\nNonce: original");
    await expect(verify("SKYCOIN4444 LOGIN\nNonce: tampered", signature)).resolves.toBe(false);
  });

  it("rejects a signature from a different private key", async () => {
    const challenge = "SKYCOIN4444 LOGIN\nNonce: other-key";
    const signature = await sign(challenge, otherPrivateKey);
    await expect(verify(challenge, signature)).resolves.toBe(false);
  });

  it("rejects a truncated signature armor", async () => {
    const challenge = "SKYCOIN4444 LOGIN\nNonce: truncated";
    const signature = await sign(challenge);
    await expect(verify(challenge, signature.slice(0, 40))).rejects.toThrow(/armored|signature/i);
  });

  it.each([
    "SKYCOIN4444 LOGIN\nFingerprint: AAA\nNonce: 1",
    "SKYCOIN4444 LOGIN\nFingerprint: AAA\nNonce: 2",
    "SKYCOIN4444 REGISTER\nUsername: sky_user\nNonce: 3",
    "challenge with unicode café",
    "challenge with newline\nsecond line",
  ])("round-trips detached signature for %#", async (challenge) => {
    const signature = await sign(challenge);
    await expect(verify(challenge, signature)).resolves.toBe(true);
    await expect(verify(`${challenge} `, signature)).resolves.toBe(false);
  });
});
