import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import {
  FOUNDER_PGP_FINGERPRINT,
  FOUNDER_PGP_PUBLIC_KEY,
  founderPublicKeyContainsPrivateMaterial,
  isAdminPgpFingerprint,
  parseAdminPgpFingerprints,
  shouldPromoteOpenIdToAdmin,
} from "./_core/admin-pgp";
import { bootstrapFounderPgpAdmin, ensureAdminRoleForFingerprint } from "./founder-admin-bootstrap";
import { fingerprintOf, readArmoredPublicKey } from "./_core/pgp-crypto";
import { resetTrustMemory } from "./trust-store";
import { getUserSky444tBalance } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { pgpIdentities, users } from "../drizzle/schema";
import { sky444tLedger } from "../drizzle/schema-extended";
import { eq } from "drizzle-orm";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 85,
    openId: "sprint85-user",
    email: "sprint85@example.com",
    name: "Sprint 85 User",
    loginMethod: "pgp",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const originalAdminFingerprints = process.env.ADMIN_PGP_FINGERPRINTS;
const originalOwnerOpenId = process.env.OWNER_OPEN_ID;

beforeEach(() => {
  resetTrustMemory();
  delete process.env.ADMIN_PGP_FINGERPRINTS;
  delete process.env.OWNER_OPEN_ID;
});

afterEach(() => {
  if (originalAdminFingerprints === undefined) delete process.env.ADMIN_PGP_FINGERPRINTS;
  else process.env.ADMIN_PGP_FINGERPRINTS = originalAdminFingerprints;
  if (originalOwnerOpenId === undefined) delete process.env.OWNER_OPEN_ID;
  else process.env.OWNER_OPEN_ID = originalOwnerOpenId;
});

describe("founder PGP admin promotion", () => {
  it("stores only the founder public key and matches the expected fingerprint", async () => {
    expect(founderPublicKeyContainsPrivateMaterial()).toBe(false);
    expect(FOUNDER_PGP_PUBLIC_KEY).toContain("BEGIN PGP PUBLIC KEY BLOCK");
    expect(FOUNDER_PGP_PUBLIC_KEY).not.toMatch(/BEGIN PGP PRIVATE KEY/i);
    const key = await readArmoredPublicKey(FOUNDER_PGP_PUBLIC_KEY);
    expect(fingerprintOf(key)).toBe(FOUNDER_PGP_FINGERPRINT);
    expect(key.isPrivate()).toBe(false);
  });

  it("auto-promotes the founder fingerprint case-insensitively", () => {
    expect(isAdminPgpFingerprint(FOUNDER_PGP_FINGERPRINT.toLowerCase())).toBe(true);
    expect(isAdminPgpFingerprint(`pgp:${FOUNDER_PGP_FINGERPRINT.toLowerCase()}`)).toBe(true);
    expect(shouldPromoteOpenIdToAdmin(`pgp:${FOUNDER_PGP_FINGERPRINT.toLowerCase()}`)).toBe(true);
    expect(isAdminPgpFingerprint("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).toBe(false);
  });

  it("honors ADMIN_PGP_FINGERPRINTS and OWNER_OPEN_ID fingerprint formats", () => {
    process.env.ADMIN_PGP_FINGERPRINTS = "  aabbccddeeff00112233445566778899aabbccdd , not-a-fingerprint ";
    expect(parseAdminPgpFingerprints()).toEqual(["AABBCCDDEEFF00112233445566778899AABBCCDD"]);
    expect(isAdminPgpFingerprint("aabbccddeeff00112233445566778899aabbccdd")).toBe(true);

    process.env.OWNER_OPEN_ID = "11223344556677889900aabbccddeeff00112233";
    expect(isAdminPgpFingerprint("11223344556677889900AABBCCDDEEFF00112233")).toBe(true);
    expect(shouldPromoteOpenIdToAdmin("pgp:11223344556677889900aabbccddeeff00112233")).toBe(true);

    process.env.OWNER_OPEN_ID = "pgp:FFEEDDCCBBAA00998877665544332211FFEEDDCC";
    expect(shouldPromoteOpenIdToAdmin("pgp:ffeeddccbbaa00998877665544332211ffeeddcc")).toBe(true);
  });

  it("bootstraps the founder public key without failing when the database is missing or present", async () => {
    const result = await bootstrapFounderPgpAdmin();
    expect(result.ok).toBe(true);
    const db = await getDb();
    if (!db) {
      expect(result.skipped).toBe(true);
      await expect(ensureAdminRoleForFingerprint(1, FOUNDER_PGP_FINGERPRINT)).resolves.toBe(false);
      return;
    }
    expect(result.skipped).toBe(false);
    const [identity] = await db.select().from(pgpIdentities).where(eq(pgpIdentities.fingerprint, FOUNDER_PGP_FINGERPRINT)).limit(1);
    expect(identity?.publicKey).toContain("BEGIN PGP PUBLIC KEY BLOCK");
    expect(identity?.publicKey).not.toMatch(/BEGIN PGP PRIVATE KEY/i);
    const [user] = await db.select().from(users).where(eq(users.id, identity!.userId)).limit(1);
    expect(user?.role).toBe("admin");
    const grantRows = await db.select().from(sky444tLedger).where(eq(sky444tLedger.ref, "founder-admin-demo-coins-v1"));
    expect(grantRows.filter((row) => row.userId === identity!.userId)).toHaveLength(1);
    expect(grantRows.find((row) => row.userId === identity!.userId)?.amount).toBe(25_000);
    expect(await getUserSky444tBalance(identity!.userId)).toBeGreaterThanOrEqual(25_000);

    const again = await bootstrapFounderPgpAdmin();
    expect(again.ok).toBe(true);
    expect(again.created).toBe(false);
    const repeatedGrantRows = await db.select().from(sky444tLedger).where(eq(sky444tLedger.ref, "founder-admin-demo-coins-v1"));
    expect(repeatedGrantRows.filter((row) => row.userId === identity!.userId)).toHaveLength(1);
  });
});

describe("admin control center authorization and mutations", () => {
  const adminMutations: Array<{
    name: string;
    call: (caller: ReturnType<typeof appRouter.createCaller>) => Promise<unknown>;
  }> = [
    { name: "operator.setRole", call: (caller) => caller.operator.setRole({ userId: 85, role: "admin" }) },
    { name: "operator.suspend", call: (caller) => caller.operator.suspend({ userId: 85, suspended: true }) },
    { name: "operator.adjustBalance", call: (caller) => caller.operator.adjustBalance({ userId: 85, delta: 5, reason: "test credit" }) },
    { name: "operator.updateSettings", call: (caller) => caller.operator.updateSettings({ registrationOpen: false }) },
    { name: "operator.warnUser", call: (caller) => caller.operator.warnUser({ userId: 85, reason: "policy warning" }) },
    { name: "operator.reviewReport", call: (caller) => caller.operator.reviewReport({ reportId: 1, action: "dismiss" }) },
    { name: "operator.skyPulseGenerateNow", call: (caller) => caller.operator.skyPulseGenerateNow({ surface: "social" }) },
    { name: "dropship.updateFulfillment", call: (caller) => caller.dropship.updateFulfillment({ orderId: 1, status: "ordered" }) },
    { name: "dropship.updateProduct", call: (caller) => caller.dropship.updateProduct({ sku: "DS-SHIRT-TEE", hidden: true }) },
    { name: "admin.updateUserRole", call: (caller) => caller.admin.updateUserRole({ userId: 85, role: "moderator" }) },
  ];

  it("rejects non-admin callers with FORBIDDEN on admin mutations", async () => {
    const caller = appRouter.createCaller(createAuthContext({ role: "user" }));
    for (const mutation of adminMutations) {
      await expect(mutation.call(caller), mutation.name).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    await expect(caller.operator.siteControls()).rejects.toBeInstanceOf(TRPCError);
    await expect(caller.operator.economyKpis()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.operator.directory({ query: "" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("lets an admin update roles, adjust SKY444T, and change site controls", async () => {
    const admin = appRouter.createCaller(createAuthContext({ id: 1, role: "admin", openId: "sprint85-admin" }));
    await expect(admin.operator.setRole({ userId: 85, role: "moderator" })).resolves.toEqual({ userId: 85, role: "moderator" });
    await expect(admin.operator.setRole({ userId: 85, role: "admin" })).resolves.toEqual({ userId: 85, role: "admin" });
    await expect(admin.operator.setRole({ userId: 85, role: "user" })).resolves.toEqual({ userId: 85, role: "user" });

    const credited = await admin.operator.adjustBalance({ userId: 85001, delta: 25, reason: "founder grant" });
    expect(credited.success).toBe(true);
    expect(credited.balance).toBe(await getUserSky444tBalance(85001));
    expect(credited.balance).toBeGreaterThanOrEqual(25);

    try {
      const settings = await admin.operator.updateSettings({
        registrationOpen: false,
        announcementMessage: "Founder maintenance window",
        siteReadOnly: true,
        financialFeaturesPaused: true,
      });
      expect(settings.registrationOpen).toBe(false);
      expect(settings.announcementMessage).toBe("Founder maintenance window");
      expect(settings.siteReadOnly).toBe(true);
      expect(settings.financialFeaturesPaused).toBe(true);

      const live = await admin.operator.siteControls();
      expect(live.settings.siteReadOnly).toBe(true);
      expect(live.financialFeaturesLive).toBe(false);

      const kpis = await admin.operator.economyKpis();
      expect(kpis.giveawayPoolTotal).toBe(250_000);
      expect(kpis.salePoolTotal).toBe(750_000);
      expect(kpis.salePriceUsd).toBe(0.44);
    } finally {
      await admin.operator.updateSettings({
        registrationOpen: true,
        siteReadOnly: false,
        financialFeaturesPaused: false,
        announcementMessage: "",
      });
    }
  });
});
