import { beforeEach, describe, expect, it } from "vitest";
import * as openpgp from "openpgp";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { pgpIdentities, users } from "../drizzle/schema";
import { appRouter } from "./routers";
import { getDb } from "./db";
import type { TrpcContext } from "./_core/context";
import {
  decryptCodesMatch,
  decryptChallengeForTests,
  generateDecryptCode,
  hashDecryptCode,
} from "./_core/pgp-decrypt";
import {
  issueDecryptChallenge,
  resetDecryptMemory,
  verifyDecryptChallenge,
} from "./pgp-decrypt-store";
import {
  appendModlog,
  listDeadDrops,
  listModlog,
  readDeadDrop,
  resetTrustMemory,
  setAntiPhishingPhrase,
  storeDeadDrop,
  getAntiPhishingPhrase,
} from "./trust-store";
import { checkDomainAuthenticity } from "./canary";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 21,
    openId: "decrypt-admin-user",
    email: "decrypt@example.com",
    name: "Decrypt User",
    loginMethod: "pgp",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

async function makeKeypair() {
  return openpgp.generateKey({
    type: "ecc",
    curve: "nistP256",
    userIDs: [{ name: "decrypt-test" }],
    format: "armored",
  });
}

async function seedLoginIdentity(publicKey: string, username = "sky_user") {
  const db = await getDb();
  if (!db) return;
  const key = await openpgp.readKey({ armoredKey: publicKey });
  const fingerprint = key.getFingerprint().toUpperCase();
  const openId = `decrypt-${fingerprint.slice(0, 24).toLowerCase()}`;
  const uniqueUsername = `${username}_${fingerprint.slice(0, 8).toLowerCase()}`.slice(0, 32);
  await db.insert(users).values({
    openId,
    name: uniqueUsername,
    username: uniqueUsername,
    loginMethod: "pgp",
  });
  const [user] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  if (!user) throw new Error("Decrypt-a-Code test user could not be created.");
  await db.insert(pgpIdentities).values({
    userId: user.id,
    fingerprint,
    publicKey,
  });
}

describe("Decrypt-a-Code challenge creation and verification", () => {
  beforeEach(() => {
    resetDecryptMemory();
    resetTrustMemory();
  });

  it("issues an encrypted one-time code and accepts the valid decrypted code", async () => {
    const keys = await makeKeypair();
    await seedLoginIdentity(keys.publicKey, "sky_user");
    const issued = await issueDecryptChallenge({
      purpose: "login",
      publicKey: keys.publicKey,
      username: "sky_user",
      code: "SKY-7K9M-2P4X",
    });
    expect(issued.encryptedMessage).toContain("BEGIN PGP MESSAGE");
    const plaintext = await decryptChallengeForTests({
      privateKeyArmored: keys.privateKey,
      encryptedMessage: issued.encryptedMessage,
    });
    expect(plaintext).toContain("SKY-7K9M-2P4X");
    const verified = await verifyDecryptChallenge({ challengeId: issued.challengeId, code: "sky-7k9m-2p4x" });
    expect(verified.fingerprint).toHaveLength(40);
  });

  it("rejects a wrong code with a constant-time hash compare", async () => {
    const keys = await makeKeypair();
    await seedLoginIdentity(keys.publicKey);
    const issued = await issueDecryptChallenge({
      purpose: "login",
      publicKey: keys.publicKey,
      code: "SKY-7K9M-2P4X",
    });
    expect(decryptCodesMatch("SKY-AAAA-BBBB", hashDecryptCode("SKY-7K9M-2P4X"))).toBe(false);
    await expect(
      verifyDecryptChallenge({ challengeId: issued.challengeId, code: "SKY-AAAA-BBBB" }),
    ).rejects.toThrow(/did not match/);
  });

  it("rejects expired and replayed codes", async () => {
    const keys = await makeKeypair();
    await seedLoginIdentity(keys.publicKey);
    const issued = await issueDecryptChallenge({
      purpose: "login",
      publicKey: keys.publicKey,
      code: "SKY-7K9M-2P4X",
      now: new Date("2026-01-01T00:00:00.000Z"),
      ttlMs: 1000,
    });
    await expect(
      verifyDecryptChallenge({
        challengeId: issued.challengeId,
        code: "SKY-7K9M-2P4X",
        now: new Date("2026-01-01T00:00:02.000Z"),
      }),
    ).rejects.toThrow(/expired or already used/);

    const fresh = await issueDecryptChallenge({
      purpose: "login",
      publicKey: keys.publicKey,
      code: "SKY-8M2N-3Q5R",
    });
    await verifyDecryptChallenge({ challengeId: fresh.challengeId, code: "SKY-8M2N-3Q5R" });
    await expect(
      verifyDecryptChallenge({ challengeId: fresh.challengeId, code: "SKY-8M2N-3Q5R" }),
    ).rejects.toThrow(/expired or already used|already consumed/);
  });

  it("generates high-entropy SKY codes", () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateDecryptCode()));
    expect(codes.size).toBe(20);
    for (const code of codes) expect(code).toMatch(/^SKY-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
});

describe("anti-phishing phrase, dead-drop, modlog, and admin RBAC", () => {
  beforeEach(() => {
    resetTrustMemory();
  });

  it("stores and returns a personal anti-phishing phrase", async () => {
    await setAntiPhishingPhrase(21, "amber circuit lantern");
    await expect(getAntiPhishingPhrase(21)).resolves.toBe("amber circuit lantern");
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.trust.setPhrase({ phrase: "amber circuit lantern" })).resolves.toEqual({ phrase: "amber circuit lantern" });
    await expect(caller.trust.phrase()).resolves.toEqual({ phrase: "amber circuit lantern" });
  });

  it("stores only ciphertext and burns a drop after reading", async () => {
    const keys = await makeKeypair();
    const ciphertext = String(await openpgp.encrypt({
      message: await openpgp.createMessage({ text: "meet at the library" }),
      encryptionKeys: await openpgp.readKey({ armoredKey: keys.publicKey }),
      format: "armored",
    }));
    expect(ciphertext).toContain("BEGIN PGP MESSAGE");
    expect(ciphertext).not.toContain("meet at the library");
    const stored = await storeDeadDrop({
      senderUserId: 21,
      recipientUserId: 22,
      recipientFingerprint: "A".repeat(40),
      ciphertext,
      burnAfterReading: true,
      ttlSeconds: 3600,
    });
    const inbox = await listDeadDrops(22);
    expect(inbox.some(item => item.id === stored.id)).toBe(true);
    const opened = await readDeadDrop(22, stored.id);
    expect(opened?.ciphertext).toContain("BEGIN PGP MESSAGE");
    expect(opened?.burned).toBe(true);
    await expect(readDeadDrop(22, stored.id)).resolves.toBeNull();
    await expect(listDeadDrops(22)).resolves.toEqual([]);
  });

  it("publishes a tamper-evident public moderation log", async () => {
    await appendModlog({
      action: "lock",
      targetType: "thread",
      targetId: "9",
      reasonCode: "LOCK",
      reason: "Locked by operator.",
      actorUserId: 1,
    });
    const feed = await listModlog(20);
    const locked = feed.find((entry) => entry.reasonCode === "LOCK" && entry.action === "lock");
    expect(locked?.reasonCode).toBe("LOCK");
    expect(locked?.entryHash).toHaveLength(64);
    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
    });
    const remote = await publicCaller.trust.modlog({ limit: 20 });
    expect(remote.some((entry) => entry.action === "lock" && entry.reasonCode === "LOCK")).toBe(true);
    expect(checkDomainAuthenticity("skycoin4444.com").authentic).toBe(true);
    expect(checkDomainAuthenticity("evil.example").authentic).toBe(false);
  });

  it("rejects non-admin operator procedures with FORBIDDEN", async () => {
    const caller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(caller.operator.settings()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.operator.directory({ query: "" })).rejects.toBeInstanceOf(TRPCError);
    await expect(caller.operator.treasury()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.operator.audit()).rejects.toMatchObject({ code: "FORBIDDEN" });
    const admin = appRouter.createCaller(createAuthContext({ id: 1, role: "admin", openId: "admin-user" }));
    await expect(admin.operator.ping()).resolves.toEqual({ ok: true, role: "admin" });
    const settings = await admin.operator.settings();
    expect(typeof settings.registrationOpen).toBe("boolean");
    expect(settings.dailyRewardCap).toBeGreaterThanOrEqual(0);
    await expect(admin.operator.settings()).resolves.toMatchObject({ dailyRewardCap: 250 });
  });
});
