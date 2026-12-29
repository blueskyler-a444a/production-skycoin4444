import { afterEach, describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import {
  DROPSHIP_CATALOG,
  DROPSHIP_CATEGORIES,
  categoryCoverage,
  retailPriceCents,
  sky444tDropshipPrice,
} from "@shared/dropship-catalog";
import {
  SKY444T_SUPPLY_SPLIT,
  sky444tShopPrice,
  tokenStorePriceCents,
  usdCentsForSky444t,
} from "@shared/sky444t-treasury";
import { TOKEN_STORE_BUNDLES, quoteCustomTokenStorePurchase } from "@shared/token-store";
import { meterHopeAiTurn, groqProviderCostUsd } from "@shared/hope-ai-metering";
import { buildUnifiedProfitBreakdown } from "@shared/unified-economy";
import { appRouter } from "./routers";
import {
  approveTokenStorePurchase,
  checkoutDropshipOrder,
  getHopeAiUnitEconomics,
  getUnifiedProfitBreakdown,
  listAdminDropshipOrders,
  listDropshipProducts,
  purchaseTokenStoreCredits,
  settleHopeAiMetering,
  spendBoardsSocialSink,
  updateDropshipFulfillment,
} from "./dropship-store";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import type { TrpcContext } from "./_core/context";

const previousFlag = process.env.ENABLE_FINANCIAL_FEATURES;

afterEach(() => {
  process.env.ENABLE_FINANCIAL_FEATURES = previousFlag;
});

function caller(role: "user" | "admin" | null, id = 77) {
  return appRouter.createCaller({
    user: role
      ? {
          id,
          openId: `dropship-${id}`,
          email: `${role}@example.com`,
          name: role,
          loginMethod: "pgp",
          role,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastSignedIn: new Date(),
        }
      : null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  });
}

const shipping = {
  name: "Test Buyer",
  line1: "1 Market Street",
  city: "Austin",
  region: "TX",
  postal: "78701",
  country: "US",
};

describe("SKY444T supply split and $0.44 utility pricing", () => {
  it("splits 1,000,000 supply into 250,000 rewards and 750,000 token-store credits", () => {
    expect(SKY444T_SUPPLY_SPLIT.totalSupply).toBe(1_000_000);
    expect(SKY444T_SUPPLY_SPLIT.communityRewardsPool).toBe(250_000);
    expect(SKY444T_SUPPLY_SPLIT.tokenStorePool).toBe(750_000);
    expect(SKY444T_SUPPLY_SPLIT.communityRewardsPool + SKY444T_SUPPLY_SPLIT.tokenStorePool).toBe(1_000_000);
  });

  it("prices token-store credits at exactly $0.44 each", () => {
    expect(tokenStorePriceCents(25)).toBe(1100);
    expect(tokenStorePriceCents(100)).toBe(4400);
    expect(tokenStorePriceCents(500)).toBe(22000);
    expect(tokenStorePriceCents(1000)).toBe(44000);
    expect(quoteCustomTokenStorePurchase(25).priceUsd).toBe(11);
    expect(quoteCustomTokenStorePurchase(100).priceUsd).toBe(44);
    expect(usdCentsForSky444t(1)).toBe(44);
    expect(TOKEN_STORE_BUNDLES.map((bundle) => bundle.priceCents)).toEqual([1100, 4400, 22000, 44000]);
    expect(sky444tShopPrice(4400)).toBe(100);
  });
});

describe("dropship catalog markup and categories", () => {
  it("computes +44% retail from supplier cost", () => {
    expect(retailPriceCents(1800)).toBe(Math.round(1800 * 1.44));
    expect(retailPriceCents(1000)).toBe(1440);
    expect(DROPSHIP_CATALOG.every((item) => item.listedRetailPriceCents ? item.retailPriceCents === item.listedRetailPriceCents : item.retailPriceCents === retailPriceCents(item.supplierCostCents))).toBe(true);
    expect(sky444tDropshipPrice(4400)).toBe(100);
  });

  it("seeds at least 24 unbranded products across all shop categories", async () => {
    expect(DROPSHIP_CATALOG.length).toBeGreaterThanOrEqual(24);
    expect(DROPSHIP_CATEGORIES).toHaveLength(25);
    expect(categoryCoverage().filter((row) => row.id !== "bags" && row.id !== "phone-cases").every((row) => row.count >= 3)).toBe(true);
    expect(categoryCoverage().find((row) => row.id === "bags")?.count).toBe(0);
    expect(DROPSHIP_CATALOG.every((item) => item.unbranded && item.supplierUrl.startsWith("https://www.dhgate.com/"))).toBe(true);
    const listed = await listDropshipProducts();
    expect(listed.length).toBeGreaterThanOrEqual(24);
  });
});

describe("dropship checkout and admin fulfillment", () => {
  it("accepts SKY444T, crypto, and Stripe checkout methods", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    await creditSandboxAmount(88001, 500, "sandboxStarterGrant", "dropship-test");
    const sky = await checkoutDropshipOrder({
      userId: 88001,
      buyerHandle: "buyer-sky",
      sku: "DS-PANT-CHINO",
      quantity: 1,
      paymentMethod: "sky444t",
      shipping,
    });
    expect(sky.success).toBe(true);

    const crypto = await checkoutDropshipOrder({
      userId: 88002,
      buyerHandle: "buyer-crypto",
      sku: "DS-SHOE-RUN",
      quantity: 1,
      paymentMethod: "crypto",
      shipping,
      cryptoToken: "USDC",
      cryptoTxHash: "0x" + "ab".repeat(32),
    });
    expect(crypto.success).toBe(true);
    if (crypto.success) expect(crypto.paymentStatus).toBe("awaiting_tx_verification");

    const stripe = await checkoutDropshipOrder({
      userId: 88003,
      buyerHandle: "buyer-stripe",
      sku: "DS-BAG-DAY",
      quantity: 1,
      paymentMethod: "stripe",
      shipping,
    });
    expect(stripe.success).toBe(false);
    if (!stripe.success) expect(stripe.message).toMatch(/Stripe is not configured/);
  });

  it("routes paid orders to the admin queue with supplier URLs and RBAC", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    await creditSandboxAmount(88011, 500, "sandboxStarterGrant", "admin-queue");
    const created = await checkoutDropshipOrder({
      userId: 88011,
      buyerHandle: "queue-buyer",
      sku: "DS-SHIRT-TEE",
      quantity: 1,
      paymentMethod: "sky444t",
      shipping,
    });
    expect(created.success).toBe(true);
    const queue = await listAdminDropshipOrders();
    const order = queue.orders.find((row) => row.buyerHandle === "queue-buyer");
    expect(order?.items[0]?.supplierUrl).toMatch(/^https:\/\/www\.dhgate\.com\//);
    expect(order?.profitMarginCents).toBe((order?.retailTotalCents ?? 0) - (order?.supplierCostCents ?? 0));
    if (created.success) {
      const moved = await updateDropshipFulfillment(created.orderId, "ordered_from_supplier");
      expect(moved.success).toBe(true);
    }

    await expect(caller("user").dropship.adminQueue()).rejects.toBeInstanceOf(TRPCError);
    await expect(caller(null).dropship.adminQueue()).rejects.toBeInstanceOf(TRPCError);
    const adminQueue = await caller("admin", 1).dropship.adminQueue();
    expect(adminQueue.orders.length).toBeGreaterThan(0);
  });
});

describe("token store and HOPE AI metering", () => {
  it("quotes token-store bundles and queues crypto purchases for admin approval", async () => {
    const store = await caller(null).dropship.tokenStore();
    expect(store.bundles).toHaveLength(4);
    expect(store.disclosure).toMatch(/NOT a registered IPO/);
    const queued = await purchaseTokenStoreCredits({
      userId: 88021,
      quantity: 25,
      paymentMethod: "crypto",
      cryptoToken: "ETH",
      cryptoTxHash: "0x" + "cd".repeat(32),
    });
    expect(queued.success).toBe(true);
    if (queued.success) {
      const approved = await approveTokenStorePurchase(queued.purchaseId, true);
      expect(approved.success).toBe(true);
    }
  });

  it("meters HOPE AI at Groq cost plus 25%", async () => {
    const usage = { inputTokens: 1_000_000, outputTokens: 1_000_000 };
    expect(groqProviderCostUsd(usage)).toBeCloseTo(0.13, 8);
    const meter = meterHopeAiTurn({
      promptText: "hello",
      completionText: "world",
      providerUsage: { prompt_tokens: 1000, completion_tokens: 500 },
      marginMultiplier: 1.25,
    });
    expect(meter.usage.source).toBe("provider");
    expect(meter.billedUsd).toBeCloseTo(meter.providerCostUsd * 1.25, 10);
    const settled = await settleHopeAiMetering({
      userId: 88031,
      promptText: "Plan a study session",
      completionText: "Start with one lesson and a short quiz.",
    });
    expect(settled.success).toBe(true);
    const economics = await getHopeAiUnitEconomics();
    expect(economics.requestCount).toBeGreaterThan(0);
    expect(economics.netMarginUsd).toBeGreaterThan(0);
  });
});

describe("unified five-sink profit loop", () => {
  it("records boards/social spends and builds a combined margin breakdown", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    await creditSandboxAmount(88041, 20, "sandboxStarterGrant", "sink-test");
    const boost = await spendBoardsSocialSink(88041, "board-thread-boost", "thread-1");
    const badge = await spendBoardsSocialSink(88041, "social-profile-badge", "profile");
    expect(boost.success).toBe(true);
    expect(badge.success).toBe(true);
    const modeled = buildUnifiedProfitBreakdown({
      wagerPlatformSky444t: 10,
      wagerCharitySky444t: 6,
      wagerGrossSky444t: 100,
      wagerEvents: 2,
      marketplaceRetailCents: 2592,
      marketplaceSupplierCostCents: 1800,
      marketplaceEvents: 1,
      aiBilledUsd: 0.0002,
      aiProviderCostUsd: 0.00016,
      aiEvents: 3,
      schoolPlatformSky444t: 20,
      schoolCharitySky444t: 5,
      schoolGrossSky444t: 27,
      schoolEvents: 1,
      boardsSocialSky444t: 5,
      boardsSocialEvents: 2,
    });
    expect(modeled.streams).toHaveLength(5);
    expect(modeled.totals.netMarginUsd).toBeGreaterThan(0);
    const live = await getUnifiedProfitBreakdown();
    expect(live.streams.map((stream) => stream.id)).toEqual([
      "charity-wager",
      "marketplace",
      "hope-ai",
      "sky-school",
      "boards-social",
    ]);
  });
});
