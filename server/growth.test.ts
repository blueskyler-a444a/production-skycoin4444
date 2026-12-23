import { describe, expect, it } from "vitest";
import {
  affiliateCommission,
  normalizeReferralRef,
  shortFingerprint,
  splitZap,
} from "@shared/growth";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import {
  attachReferralOnRegister,
  buyHopeAiCredits,
  ensureReferralProfile,
  getCharityMilestones,
  getReferralDashboard,
  listNotifications,
  markAllNotificationsRead,
  maybeQualifyReferral,
  payAffiliateCommission,
  rememberGrowthIdentity,
  sendZap,
  unlockProWithSky444t,
} from "./growth-store";
import { appRouter } from "./routers";

describe("growth economy helpers", () => {
  it("builds short fingerprints and zap splits", () => {
    expect(shortFingerprint("abcd efgh 1234")).toBe("ABCDEFGH");
    expect(normalizeReferralRef("abcd-efgh")).toBe("ABCDEFGH");
    expect(splitZap(10)).toEqual({ creator: 8, charity: 1, platform: 1 });
    expect(splitZap(20)).toEqual({ creator: 18, charity: 1, platform: 1 });
    expect(splitZap(100)).toEqual({ creator: 90, charity: 5, platform: 5 });
  });

  it("keeps affiliate commission from zeroing platform margin", () => {
    expect(affiliateCommission(100, 5)).toBe(4);
    expect(affiliateCommission(100, 80)).toBe(5);
    expect(affiliateCommission(10, 1)).toBe(0);
  });
});

describe("referral, zap, notification, and charity growth store", () => {
  it("pays an idempotent referral bonus after a qualifying action and blocks self-referral", async () => {
    rememberGrowthIdentity(91001, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "alpha");
    rememberGrowthIdentity(91002, "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", "bravo");
    await ensureReferralProfile(91001, "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "alpha");
    const self = await attachReferralOnRegister({
      userId: 91001,
      fingerprint: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      handle: "alpha",
      ref: "AAAAAAAA",
    });
    expect(self.attached).toBe(false);

    const attached = await attachReferralOnRegister({
      userId: 91002,
      fingerprint: "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
      handle: "bravo",
      ref: "AAAAAAAA",
    });
    expect(attached.attached).toBe(true);

    const unpaid = await maybeQualifyReferral(91002, "dailyQuest");
    expect(unpaid.paid).toBe(true);
    const again = await maybeQualifyReferral(91002, "charityWager");
    expect(again.paid).toBe(false);

    const dash = await getReferralDashboard(91001);
    expect(dash.referralPath).toBe("/signup?ref=AAAAAAAA");
    expect(dash.qualifiedCount).toBeGreaterThanOrEqual(1);
    expect(dash.earnedSky444t).toBeGreaterThanOrEqual(20);
  });

  it("pays a 5% affiliate commission and records inbox notices", async () => {
    rememberGrowthIdentity(91011, "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC", "caster");
    rememberGrowthIdentity(91012, "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD", "draft");
    await ensureReferralProfile(91011, "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC", "caster");
    await attachReferralOnRegister({
      userId: 91012,
      fingerprint: "DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD",
      handle: "draft",
      ref: "CCCCCCCC",
    });
    const paid = await payAffiliateCommission({
      spenderUserId: 91012,
      spendSky444t: 100,
      kind: "superShop",
      ref: "order-1",
      platformTake: 20,
    });
    expect(paid.paid).toBe(true);
    expect(paid.amount).toBe(5);
    const notices = await listNotifications(91011);
    expect(notices.items.some((item) => item.kind === "affiliatePayout" || item.kind === "referralSignup")).toBe(true);
    await markAllNotificationsRead(91011);
    const after = await listNotifications(91011);
    expect(after.unread).toBe(0);
  });

  it("splits zaps 90/5/5, unlocks Pro, and advances charity champions", async () => {
    await creditSandboxAmount(91021, 80, "testGrant", "zap-seed");
    await creditSandboxAmount(91022, 10, "testGrant", "creator-seed");
    const zap = await sendZap({
      fromUserId: 91021,
      toUserId: 91022,
      targetType: "board",
      targetId: "44",
      amount: 20,
    });
    expect(zap.success).toBe(true);
    if (zap.success) expect(zap.split).toEqual({ creator: 18, charity: 1, platform: 1 });

    const pro = await unlockProWithSky444t(91021, "NEON");
    expect(pro.success).toBe(true);

    const hope = await buyHopeAiCredits(91021, "spark");
    expect(hope.success).toBe(true);

    const charity = await getCharityMilestones();
    expect(charity.milestones.length).toBe(4);
    expect(charity.champions.some((row) => row.points > 0)).toBe(true);
  });

  it("exposes growth procedures on the app router", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: { headers: {} } as any,
      res: {} as any,
    });
    const pulse = await caller.growthLoop.pulse();
    expect(Array.isArray(pulse.items)).toBe(true);
    const milestones = await caller.growthLoop.charityMilestones();
    expect(milestones.milestones[0]?.label).toBe("First Light");
  });
});
