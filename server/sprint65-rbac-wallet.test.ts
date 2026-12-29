import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 65,
    openId: "sprint65-user",
    email: "sprint65@example.com",
    name: "Sprint 65 User",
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

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const adminCalls: Array<{
  name: string;
  call: (caller: ReturnType<typeof appRouter.createCaller>) => Promise<unknown>;
}> = [
  { name: "admin.users", call: (caller) => caller.admin.users({ limit: 1, offset: 0 }) },
  { name: "admin.moderationQueue", call: (caller) => caller.admin.moderationQueue({ limit: 1 }) },
  { name: "admin.contentReportQueue", call: (caller) => caller.admin.contentReportQueue({ limit: 1 }) },
  { name: "admin.moderationAppeals", call: (caller) => caller.admin.moderationAppeals({ limit: 1 }) },
  { name: "admin.systemLogs", call: (caller) => caller.admin.systemLogs({ limit: 1 }) },
  { name: "admin.approvePayout", call: (caller) => caller.admin.approvePayout({ payoutId: 1 }) },
  { name: "admin.rejectPayout", call: (caller) => caller.admin.rejectPayout({ payoutId: 1, reason: "preview" }) },
  { name: "charity.reviewQueue", call: (caller) => caller.charity.reviewQueue({ limit: 1 }) },
  { name: "charity.reviewHistory", call: (caller) => caller.charity.reviewHistory({ campaignId: 1, limit: 1 }) },
  { name: "hopeAI.moderateContent", call: (caller) => caller.hopeAI.moderateContent({ contentId: "1", content: "hello" }) },
  { name: "moderation.queue", call: (caller) => caller.moderation.queue({ limit: 1 }) },
  { name: "moderation.moderationAudit", call: (caller) => caller.moderation.moderationAudit({ limit: 1 }) },
  { name: "translation.clearCache", call: (caller) => caller.translation.clearCache() },
  { name: "skySchool.seedCourses", call: (caller) => caller.skySchool.seedCourses() },
  { name: "algorithm.analyzeFraud", call: (caller) => caller.algorithm.analyzeFraud({ targetUserId: "65" }) },
  { name: "aiPersonas.seedIfEmpty", call: (caller) => caller.aiPersonas.seedIfEmpty() },
  { name: "admin.updateUserRole", call: (caller) => caller.admin.updateUserRole({ userId: 65, role: "admin" }) },
  { name: "admin.broadcastNotification", call: (caller) => caller.admin.broadcastNotification({ title: "x", body: "y" }) },
  { name: "admin.fraudAlerts", call: (caller) => caller.admin.fraudAlerts() },
  { name: "admin.pendingPayouts", call: (caller) => caller.admin.pendingPayouts() },
  { name: "charity.reviewCampaign", call: (caller) => caller.charity.reviewCampaign({ campaignId: 1, decision: "rejected", notes: "Needs more evidence." }) },
  { name: "moderation.resolve", call: (caller) => caller.moderation.resolve({ reportId: "1", action: "dismiss" }) },
  { name: "moderation.banUser", call: (caller) => caller.moderation.banUser({ userId: 2, reason: "spam abuse" }) },
  { name: "algorithm.getRunningTests", call: (caller) => caller.algorithm.getRunningTests() },
  { name: "translation.getCacheStats", call: (caller) => caller.translation.getCacheStats() },
  { name: "aiPersonas.runCycle", call: (caller) => caller.aiPersonas.runCycle({ count: 1 }) },
];

const protectedCalls: Array<{
  name: string;
  call: (caller: ReturnType<typeof appRouter.createCaller>) => Promise<unknown>;
}> = [
  { name: "wallet.send", call: (caller) => caller.wallet.send({ to: "sky1", amount: 1 }) },
  { name: "wallet.initiateTransaction", call: (caller) => caller.wallet.initiateTransaction({ to: "sky1", amount: 1, currency: "SKY444" }) },
  { name: "wallet.getBalance", call: (caller) => caller.wallet.getBalance() },
  { name: "wallet.getWalletSummary", call: (caller) => caller.wallet.getWalletSummary() },
  { name: "charity.donate", call: (caller) => caller.charity.donate({ campaignId: 1, amount: 1 }) },
  { name: "skySchool.submitQuiz", call: (caller) => caller.skySchool.submitQuiz({ courseId: 1, lessonId: 1, answers: [1], correctAnswers: [1] }) },
  { name: "skySchool.getLearningPath", call: (caller) => caller.skySchool.getLearningPath() },
  { name: "hopeAI.clearLocalContext", call: (caller) => caller.hopeAI.clearLocalContext() },
];

describe("Sprint 65 RBAC guards", () => {
  it.each(adminCalls)("rejects ordinary users from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(call(caller)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it.each(adminCalls)("rejects anonymous callers from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(call(caller)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it.each(protectedCalls)("rejects anonymous callers from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(call(caller)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("lets anonymous callers use the HOPE AI guest trial", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.hopeAI.chat({ messageText: "hello" })).resolves.toMatchObject({
      guestTrial: { limit: 3 },
    });
  });
});

describe("wallet and charity fail-closed money movement", () => {
  it("keeps wallet.send fail-closed while financial features are off", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.wallet.send({ to: "sky1recipient", amount: 5, token: "SKY444" })).resolves.toMatchObject({
      success: false,
      txHash: "",
    });
  });

  it("keeps wallet.initiateTransaction fail-closed while financial features are off", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(
      caller.wallet.initiateTransaction({ to: "sky1recipient", amount: 5, currency: "SKY444" }),
    ).resolves.toMatchObject({
      success: false,
      txId: "",
    });
  });

  it("does not invent staking rewards in the wallet summary", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.wallet.getWalletSummary()).resolves.toMatchObject({
      rewards: 0,
      rewardsEnabled: false,
      valuationStatus: "unavailable",
    });
  });

  it("keeps charity donations fail-closed and unrecorded", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.charity.donate({ campaignId: 1, amount: 25 })).resolves.toEqual({
      success: false,
      message: "Charity donation processing is not connected yet. No funds were moved or recorded.",
    });
  });

  it("keeps charity voting fail-closed", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.charity.vote({ campaignId: 1, vote: "up" })).resolves.toMatchObject({
      success: false,
    });
  });

  it("hides public donor lists and leaderboards", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.charity.donors({ campaignId: 1 })).resolves.toEqual([]);
    await expect(caller.charity.leaderboard({ campaignId: 1 })).resolves.toEqual([]);
  });

  it.each([0, -1, 0.5])("rejects charity donation amount %s before any transfer", async (amount) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.charity.donate({ campaignId: 1, amount })).rejects.toBeTruthy();
  });
});
