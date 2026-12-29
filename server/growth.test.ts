import { afterAll, describe, expect, it } from "vitest";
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

const previousFinancial = process.env.ENABLE_FINANCIAL_FEATURES;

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
  process.env.ENABLE_FINANCIAL_FEATURES = "true";
  const stamp = Date.now();
  const referrerId = 920000000 + (stamp % 100000);
  const refereeId = referrerId + 1;
  const affiliateReferrerId = referrerId + 10;
  const affiliateRefereeId = referrerId + 11;
  const zapperId = referrerId + 20;
  const creatorId = referrerId + 21;
  const fp = (userId: number, tag: string) => `${tag}${userId.toString(16).toUpperCase().padStart(8, "0")}${"F".repeat(31)}`.slice(0, 40);
  const referrerFp = fp(referrerId, "A");
  const refereeFp = fp(refereeId, "B");
  const affiliateReferrerFp = fp(affiliateReferrerId, "C");
  const affiliateRefereeFp = fp(affiliateRefereeId, "D");

  it("pays an idempotent referral bonus after a qualifying action and blocks self-referral", async () => {
    rememberGrowthIdentity(referrerId, referrerFp, "alpha");
    rememberGrowthIdentity(refereeId, refereeFp, "bravo");
    await ensureReferralProfile(referrerId, referrerFp, "alpha");
    const self = await attachReferralOnRegister({
      userId: referrerId,
      fingerprint: referrerFp,
      handle: "alpha",
      ref: referrerFp.slice(0, 8),
    });
    expect(self.attached).toBe(false);

    const attached = await attachReferralOnRegister({
      userId: refereeId,
      fingerprint: refereeFp,
      handle: "bravo",
      ref: referrerFp.slice(0, 8),
    });
    expect(attached.attached).toBe(true);

    const unpaid = await maybeQualifyReferral(refereeId, "dailyQuest");
    expect(unpaid.paid).toBe(true);
    const again = await maybeQualifyReferral(refereeId, "charityWager");
    expect(again.paid).toBe(false);

    const dash = await getReferralDashboard(referrerId);
    expect(dash.referralPath).toBe(`/signup?ref=${referrerFp.slice(0, 8)}`);
    expect(dash.qualifiedCount).toBeGreaterThanOrEqual(1);
    expect(dash.earnedSky444t).toBeGreaterThanOrEqual(20);
  });

  it("attaches Sprint 81 viral invite handles as referral refs", async () => {
    const handleReferrerId = referrerId + 40;
    const handleRefereeId = referrerId + 41;
    const handleReferrerFp = fp(handleReferrerId, "E");
    const handleRefereeFp = fp(handleRefereeId, "F");
    rememberGrowthIdentity(handleReferrerId, handleReferrerFp, "viralhost");
    rememberGrowthIdentity(handleRefereeId, handleRefereeFp, "viralguest");
    await ensureReferralProfile(handleReferrerId, handleReferrerFp, "viralhost");
    const attached = await attachReferralOnRegister({
      userId: handleRefereeId,
      fingerprint: handleRefereeFp,
      handle: "viralguest",
      ref: "viralhost",
    });
    expect(attached.attached).toBe(true);
  });

  it("pays a 5% affiliate commission and records inbox notices", async () => {
    rememberGrowthIdentity(affiliateReferrerId, affiliateReferrerFp, "caster");
    rememberGrowthIdentity(affiliateRefereeId, affiliateRefereeFp, "draft");
    await ensureReferralProfile(affiliateReferrerId, affiliateReferrerFp, "caster");
    await attachReferralOnRegister({
      userId: affiliateRefereeId,
      fingerprint: affiliateRefereeFp,
      handle: "draft",
      ref: affiliateReferrerFp.slice(0, 8),
    });
    const paid = await payAffiliateCommission({
      spenderUserId: affiliateRefereeId,
      spendSky444t: 100,
      kind: "superShop",
      ref: `order-${stamp}`,
      platformTake: 20,
    });
    expect(paid.paid).toBe(true);
    expect(paid.amount).toBe(5);
    const notices = await listNotifications(affiliateReferrerId);
    expect(notices.items.some((item) => item.kind === "affiliatePayout" || item.kind === "referralSignup")).toBe(true);
    await markAllNotificationsRead(affiliateReferrerId);
    const after = await listNotifications(affiliateReferrerId);
    expect(after.unread).toBe(0);
  });

  it("splits zaps 90/5/5, unlocks Pro, and advances charity champions", async () => {
    await creditSandboxAmount(zapperId, 80, "testGrant", `zap-seed-${stamp}`);
    await creditSandboxAmount(creatorId, 10, "testGrant", `creator-seed-${stamp}`);
    const zap = await sendZap({
      fromUserId: zapperId,
      toUserId: creatorId,
      targetType: "board",
      targetId: "44",
      amount: 20,
    });
    expect(zap.success).toBe(true);
    if (zap.success) expect(zap.split).toEqual({ creator: 18, charity: 1, platform: 1 });

    const pro = await unlockProWithSky444t(zapperId, "NEON");
    expect(pro.success).toBe(true);

    const hope = await buyHopeAiCredits(zapperId, "spark");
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

  it("fail-closes zaps and referral payouts when financial features are off", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    const zap = await sendZap({
      fromUserId: zapperId,
      toUserId: creatorId,
      targetType: "board",
      targetId: "44",
      amount: 5,
    });
    expect(zap.success).toBe(false);
    const paid = await maybeQualifyReferral(refereeId, "dailyQuest");
    expect(paid.paid).toBe(false);
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
  });
});

afterAll(() => {
  if (previousFinancial === undefined) delete process.env.ENABLE_FINANCIAL_FEATURES;
  else process.env.ENABLE_FINANCIAL_FEATURES = previousFinancial;
});
