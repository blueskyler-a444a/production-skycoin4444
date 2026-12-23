import { describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { assertSafeCronExpression } from "./_core/cron-expression";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 63,
    openId: "sprint63-user",
    email: "sprint63@example.com",
    name: "Sprint 63 User",
    loginMethod: "manus",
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

describe("Sprint 63 fail-closed APIs", () => {
  it("rejects anonymous gamification reads", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.gamification.getState()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns unpublished gamification state without invented tokens or streaks", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.gamification.getState()).resolves.toMatchObject({
      xp: 0,
      tokens: 0,
      streakDays: 0,
      unpublished: true,
    });
    await expect(caller.gamification.getSpinPrizes()).resolves.toEqual([]);
    await expect(caller.gamification.achievements.list()).resolves.toEqual([]);
  });

  it("rejects spin, claim, and login reward mutations", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.gamification.spin()).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    await expect(caller.gamification.claimTier({ tier: 1 })).rejects.toBeInstanceOf(TRPCError);
    await expect(caller.gamification.recordLogin()).rejects.toMatchObject({
      message: expect.stringMatching(/unpublished/i),
    });
  });

  it("keeps sprint scheduling admin-only and rejects untrusted cron strings", async () => {
    const userCaller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(
      userCaller.sprint.scheduleRecurring({ cronExpression: "0 0 */6 * * *" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const adminCaller = appRouter.createCaller(createAuthContext({ role: "admin" }));
    await expect(
      adminCaller.sprint.scheduleRecurring({ cronExpression: "0 0 */0 * * *" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(() => assertSafeCronExpression("0 0 */6 * * *")).not.toThrow();
  });

  it("does not invent GitHub stars when the public listing is unavailable", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const repos = await caller.feed.github();
    expect(Array.isArray(repos)).toBe(true);
    expect(repos.some((repo) => repo.name === "skycoin4444-core" && repo.stars === 444)).toBe(false);
  });

  it("returns public trust-safety stats from the journaled trust_scores table", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const stats = await caller.trustSafety.getSafetyStats();
    expect(stats.trustScores.totalScored).toEqual(expect.any(Number));
    expect(stats.moderationActions24h.every((row) => typeof row.actionType === "string")).toBe(true);
    expect(stats.auditEvents24h.every((row) => typeof row.severity === "string")).toBe(true);
  });

  it("keeps trust-safety moderation admin-only", async () => {
    const userCaller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(userCaller.trustSafety.getModerationRules()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(userCaller.trustSafety.toggleRule({ ruleId: 1, isActive: false })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(userCaller.trustSafety.getAuditLog({ limit: 10 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(userCaller.trustSafety.getRateLimitStats()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      userCaller.trustSafety.applyModerationAction({
        userId: 63,
        actionType: "flag",
        reason: "should stay admin-only",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("fail-closes leftover financial mutations while features stay off", async () => {
    const userCaller = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(
      userCaller.enterprise.economy.burn({ token: "SKY444", amount: 1, reason: "preview burn" }),
    ).resolves.toMatchObject({ success: false });
    await expect(
      userCaller.gamefi.declareWar({ defenderGuildId: 2, wager: 1000 }),
    ).resolves.toMatchObject({ success: false });
    await expect(userCaller.gamefi.claimDailyReward()).resolves.toMatchObject({
      success: false,
      message: expect.stringMatching(/disabled/i),
    });
  });

  it("does not invent recommendation reasons for a missing post", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.feed.whySeeing({ postId: 9_999_999 })).resolves.toEqual({
      reasons: ["No stored ranking reason is available for this post"],
    });
  });
});
