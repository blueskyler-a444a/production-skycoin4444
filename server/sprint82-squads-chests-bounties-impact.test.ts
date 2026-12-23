import { describe, expect, it } from "vitest";
import {
  CHEST_REQUIRED_CLAIMS,
  SQUAD_MEMBER_CAP,
  splitBountyEscrow,
  squadScorePoints,
} from "@shared/sprint82";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";
import {
  approveBounty,
  cancelBounty,
  claimBounty,
  claimMysteryChest,
  createBounty,
  createMysteryChest,
  createSquad,
  forceExpireChestForTests,
  getImpactMap,
  getSquadLeaderboard,
  joinSquad,
  recordImpactReceipt,
  recordSquadTurfScore,
  rememberSprint82User,
  submitBountyProof,
  verifyImpactReceipt,
} from "./sprint82-store";

const stamp = Date.now() % 100000;
const ids = {
  captain: 820000 + stamp,
  m2: 820100 + stamp,
  m3: 820200 + stamp,
  m4: 820300 + stamp,
  m5: 820400 + stamp,
  m6: 820500 + stamp,
  chestA: 821000 + stamp,
  chestB: 821100 + stamp,
  chestC: 821200 + stamp,
  chestD: 821300 + stamp,
  poster: 822000 + stamp,
  helper: 822100 + stamp,
  refundPoster: 822200 + stamp,
};

async function seedUser(id: number, createdAt = new Date()) {
  rememberSprint82User(id, `s82${id}`, createdAt);
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({
      id,
      openId: `sprint82-${id}`,
      name: `sprint82-${id}`,
      username: `s82${id}`,
      createdAt,
    });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

function createAuthContext(id: number): TrpcContext {
  return {
    user: {
      id,
      openId: `sprint82-${id}`,
      name: `sprint82-${id}`,
      role: "user",
      email: null,
    } as TrpcContext["user"],
    req: { protocol: "https", headers: {}, ip: `203.0.113.${id % 200}` } as unknown as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 82 squads, chests, bounties, and impact receipts", () => {
  it("splits bounty escrow 85/10/5 and scores squad sources", () => {
    expect(splitBountyEscrow(100)).toEqual({ reward: 100, helper: 85, charity: 10, platform: 5 });
    expect(splitBountyEscrow(25).helper + splitBountyEscrow(25).charity + splitBountyEscrow(25).platform).toBe(25);
    expect(squadScorePoints("lesson", 1)).toBeGreaterThan(squadScorePoints("tip", 1));
    expect(SQUAD_MEMBER_CAP).toBe(5);
    expect(CHEST_REQUIRED_CLAIMS).toBe(3);
  });

  it("creates a squad, enforces the 5-member cap, and records turf war score", async () => {
    await Promise.all([ids.captain, ids.m2, ids.m3, ids.m4, ids.m5, ids.m6].map((id) => seedUser(id)));
    const created = await createSquad({
      userId: ids.captain,
      name: "Neon Wardens",
      tag: `N${String(stamp).slice(-3).padStart(3, "0")}`.slice(0, 4).toUpperCase(),
      motto: "Tips for turf",
      colorAccent: "#00ff9d",
    });
    expect(created.success, "message" in created ? created.message : "").toBe(true);
    if (!created.success) return;
    for (const userId of [ids.m2, ids.m3, ids.m4, ids.m5]) {
      const joined = await joinSquad({ userId, inviteCode: created.squad.inviteCode });
      expect(joined.success, "message" in joined ? joined.message : "").toBe(true);
    }
    const overflow = await joinSquad({ userId: ids.m6, inviteCode: created.squad.inviteCode });
    expect(overflow.success).toBe(false);
    if (!overflow.success) expect(overflow.message).toMatch(/5 members/);
    const scored = await recordSquadTurfScore({
      userId: ids.captain,
      source: "tip",
      sourceRef: `tip:sprint82:${stamp}`,
      amount: 12,
    });
    expect(scored.success).toBe(true);
    const lesson = await recordSquadTurfScore({
      userId: ids.m2,
      source: "lesson",
      sourceRef: `lesson:sprint82:${stamp}`,
      amount: 1,
    });
    expect(lesson.success).toBe(true);
    const board = await getSquadLeaderboard();
    const row = board.entries.find((entry) => entry.squadId === created.squad.id);
    expect(row?.score).toBeGreaterThan(0);
    expect(row?.memberCount).toBe(5);
    const caller = appRouter.createCaller(createAuthContext(ids.captain));
    const mine = await caller.squads.me();
    expect(mine.squad?.tag).toHaveLength(4);
  });

  it("unlocks a co-op chest after three unique claims and rejects duplicates plus expiry", async () => {
    await Promise.all([ids.chestA, ids.chestB, ids.chestC, ids.chestD].map((id) => seedUser(id, new Date())));
    const created = await createMysteryChest({ userId: ids.chestA, deviceId: `device-${ids.chestA}`, ip: "198.51.100.10" });
    expect(created.success, "message" in created ? created.message : "").toBe(true);
    if (!created.success) return;
    const duplicate = await claimMysteryChest({
      userId: ids.chestA,
      code: created.chest.code,
      deviceId: `device-${ids.chestA}-again`,
      ip: "198.51.100.11",
    });
    expect(duplicate.success).toBe(false);
    const friendB = await claimMysteryChest({
      userId: ids.chestB,
      code: created.chest.code,
      deviceId: `device-${ids.chestB}`,
      ip: "198.51.100.12",
    });
    expect(friendB.success, "message" in friendB ? friendB.message : "").toBe(true);
    const sameDevice = await claimMysteryChest({
      userId: ids.chestD,
      code: created.chest.code,
      deviceId: `device-${ids.chestB}`,
      ip: "198.51.100.13",
    });
    expect(sameDevice.success).toBe(false);
    const friendC = await claimMysteryChest({
      userId: ids.chestC,
      code: created.chest.code,
      deviceId: `device-${ids.chestC}`,
      ip: "198.51.100.14",
    });
    expect(friendC.success, "message" in friendC ? friendC.message : "").toBe(true);
    if (friendC.success) expect(friendC.chest.status).toBe("opened");
    expect(await getUserSky444tBalance(ids.chestA)).toBeGreaterThan(0);

    const expired = await createMysteryChest({ userId: ids.chestD, deviceId: `device-exp-${ids.chestD}`, ip: "198.51.100.20" });
    expect(expired.success, "message" in expired ? expired.message : "").toBe(true);
    if (!expired.success) return;
    expect(await forceExpireChestForTests(expired.chest.code)).toBe(true);
    const late = await claimMysteryChest({
      userId: ids.chestB,
      code: expired.chest.code,
      deviceId: `device-late-${ids.chestB}`,
      ip: "198.51.100.21",
    });
    expect(late.success).toBe(false);
    if (!late.success) expect(late.message).toMatch(/expired/);
  });

  it("locks bounty escrow, releases 85/10/5 on approval, and refunds cancels", async () => {
    await seedUser(ids.poster);
    await seedUser(ids.helper);
    await seedUser(ids.refundPoster);
    await creditSandboxAmount(ids.poster, 200, "sandboxStarterGrant", `sprint82-bounty-${stamp}`);
    await creditSandboxAmount(ids.refundPoster, 80, "sandboxStarterGrant", `sprint82-refund-${stamp}`);
    const posted = await createBounty({
      posterId: ids.poster,
      title: "Fix a CSS overflow",
      description: "Need a 390px layout fix on the squad card.",
      category: "code-help",
      rewardSky444t: 100,
    });
    expect(posted.success, "message" in posted ? posted.message : "").toBe(true);
    if (!posted.success) return;
    expect(await getUserSky444tBalance(ids.poster)).toBe(100);
    const claimed = await claimBounty(ids.helper, posted.bounty.id);
    expect(claimed.success, "message" in claimed ? claimed.message : "").toBe(true);
    const proof = await submitBountyProof(ids.helper, posted.bounty.id, "Shipped the overflow patch with screenshots.");
    expect(proof.success, "message" in proof ? proof.message : "").toBe(true);
    const approved = await approveBounty(ids.poster, posted.bounty.id);
    expect(approved.success, "message" in approved ? approved.message : "").toBe(true);
    if (approved.success) expect(approved.split).toEqual({ reward: 100, helper: 85, charity: 10, platform: 5 });
    expect(await getUserSky444tBalance(ids.helper)).toBeGreaterThanOrEqual(85);

    const refundable = await createBounty({
      posterId: ids.refundPoster,
      title: "Logo sketch",
      description: "Need a neon mark for the crew tag.",
      category: "design-logos",
      rewardSky444t: 40,
    });
    expect(refundable.success, "message" in refundable ? refundable.message : "").toBe(true);
    if (!refundable.success) return;
    const cancelled = await cancelBounty(ids.refundPoster, refundable.bounty.id);
    expect(cancelled.success, "message" in cancelled ? cancelled.message : "").toBe(true);
    expect(await getUserSky444tBalance(ids.refundPoster)).toBe(80);
  });

  it("signs charity receipts with SHA-256 and verifies the PGP proof", async () => {
    const receipt = await recordImpactReceipt({
      batchId: `sprint82-receipt-${stamp}`,
      categoryHint: "education",
      source: "lesson",
      amountSky444t: 10,
      impactPoints: 12,
    });
    expect(receipt.sha256).toHaveLength(64);
    expect(receipt.pgpSignature).toMatch(/BEGIN PGP SIGNATURE/);
    const verified = await verifyImpactReceipt(receipt.batchId);
    expect(verified.success, verified.message).toBe(true);
    expect(verified.hashMatches).toBe(true);
    expect(verified.signatureValid).toBe(true);
    const map = await getImpactMap();
    expect(map.categories.map((category) => category.label)).toEqual([
      "Youth & Education",
      "Community Relief",
      "Open Tech & Accessibility",
      "Mistake Jar Redemption",
      "Arcade & Tips",
    ]);
    const caller = appRouter.createCaller(createAuthContext(ids.captain));
    const checked = await caller.impactMap.verify({ batchId: receipt.batchId });
    expect(checked.success).toBe(true);
  });
});
