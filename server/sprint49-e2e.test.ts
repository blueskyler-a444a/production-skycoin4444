import { describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { COOKIE_NAME } from "../shared/const";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): { ctx: TrpcContext; clearedCookies: Array<{ name: string; options: Record<string, unknown> }> } {
  const clearedCookies: Array<{ name: string; options: Record<string, unknown> }> = [];
  const user: AuthenticatedUser = {
    id: 11,
    openId: "sprint49-user",
    email: "sprint49@example.com",
    name: "Sprint 49 User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    ctx: {
      user,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {
        clearCookie: (name: string, options: Record<string, unknown>) => {
          clearedCookies.push({ name, options });
        },
      } as unknown as TrpcContext["res"],
    },
    clearedCookies,
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 49 auth and session lifecycle", () => {
  it("returns null for anonymous auth.me", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.auth.me()).resolves.toBeNull();
  });

  it("returns the authenticated user for auth.me", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const me = await caller.auth.me();
    expect(me?.openId).toBe("sprint49-user");
  });

  it("clears the session cookie on logout even without a current user", async () => {
    const clearedCookies: Array<{ name: string; options: Record<string, unknown> }> = [];
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: {
        clearCookie: (name: string, options: Record<string, unknown>) => {
          clearedCookies.push({ name, options });
        },
      } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    await expect(caller.auth.logout()).resolves.toEqual({ success: true });
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({ httpOnly: true, sameSite: "lax", maxAge: -1 });
  });
});

describe("Sprint 49 authorization and fail-closed gates", () => {
  it("rejects anonymous mutations other than logout", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.social44.sendDM({ recipientId: 2, content: "hello" })).rejects.toBeInstanceOf(TRPCError);
    await expect(caller.stripe.handleWebhook({ event: { type: "payment_intent.succeeded" } })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.wave4Admin.banUser({ userId: 2 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects non-admin access to admin preview routes", async () => {
    const { ctx } = createAuthContext({ role: "user" });
    const caller = appRouter.createCaller(ctx);
    await expect(caller.wave4Admin.getUsers()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.admin.stats()).rejects.toThrow();
  });

  it("keeps token-sale stats and leaderboard fail-closed", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const stats = await caller.ico.getStats();
    expect(stats.saleOpen).toBe(false);
    expect(stats.totalRaisedUSD).toBe(0);
    await expect(caller.ico.getLeaderboard()).resolves.toEqual([]);
    const tiers = await caller.ico.getTiers();
    expect(tiers.every(tier => tier.status === "disabled" && tier.priceUSD === null)).toBe(true);
  });

  it("keeps financial mutations disabled for authenticated users", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.stripe.handleWebhook({ event: { type: "payment_intent.succeeded" } })).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
    });
    const checkout = await caller.ico.createCheckout({ tierId: "presale", usdAmount: 50, origin: "https://example.com" }).catch((error: TRPCError) => error);
    expect(checkout).toBeInstanceOf(Error);
  });

  it("requires authentication for private messaging reads", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.social44.getDMs({ withUserId: 2 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.dm.conversations()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects anonymous suggested-follow queries used by public social pages", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.user.suggestedFollows()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("does not publish fabricated trading or payment metrics", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const signals = await caller.ai.getSignals();
    expect(signals.winRate).toBe(0);
    expect(signals.activeStrategies).toBe(0);
    const personas = await caller.aiPersonas.getBlendedFeed({ limit: 10, offset: 0 });
    expect(personas.posts).toEqual([]);
    expect(personas.total).toBe(0);
    const profile = await caller.legendary.founderProfile();
    expect(profile.reputationScore).toBeNull();
    expect(profile.platformStats.pagesBuilt).toBeNull();
    const health = await caller.ai.getHealth();
    expect(health.llm).toBe("not verified");
  });

  it("rejects anonymous access to flat admin and payment preview routes", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.listUsers()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.getAuditLogs()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.wave4Security.getAuditLog()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.wave4Payments.getPayouts()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.getSessions()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("keeps public treasury, ads, search-adjacent, and payout approval surfaces fail-closed", async () => {
    const publicCaller = appRouter.createCaller(createPublicContext());
    const treasury = await publicCaller.governance.treasury();
    expect(treasury).toMatchObject({ total: 0, status: "unavailable" });
    await expect(publicCaller.ads.placements()).resolves.toEqual([]);
    await expect(publicCaller.ads.sponsorships()).resolves.toEqual([]);
    const stats = await publicCaller.governance.stats();
    expect(stats.treasuryBalance).toBe(0);
    const activity = await publicCaller.platform.activity();
    expect(activity.every(item => !("userId" in item))).toBe(true);

    const { ctx } = createAuthContext({ role: "admin" });
    const admin = appRouter.createCaller(ctx);
    await expect(admin.admin.approvePayout({ payoutId: 1 })).resolves.toMatchObject({ success: false });
    await expect(admin.wave2Marketplace.buy({ listingId: 1 })).resolves.toMatchObject({ success: false });
  });

  it("keeps authenticated trading, payout, and market-scan mutations fail-closed", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.openTrade({ symbol: "SKY444", side: "buy", amount: 1 })).resolves.toMatchObject({ success: false });
    await expect(caller.wave4Payments.requestPayout({ amount: 10 })).resolves.toMatchObject({ success: false });
    await expect(caller.ai.scanMarkets()).resolves.toMatchObject({ signals: [] });
    await expect(caller.ai.analyzeMarket({ symbol: "BTC" })).resolves.toMatchObject({
      analysis: expect.stringMatching(/disabled/i),
    });
  });
});
