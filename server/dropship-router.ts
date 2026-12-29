import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { CRYPTO_PAYMENT_TOKENS, DROPSHIP_FULFILLMENT_STATUSES } from "@shared/dropship-catalog";
import * as store from "./dropship-store";
import { attachMediaToProducts } from "./sprint101-store";

const shippingSchema = z.object({
  name: z.string().trim().min(1).max(120),
  line1: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(80),
  region: z.string().trim().min(1).max(80),
  postal: z.string().trim().min(1).max(32),
  country: z.string().trim().min(1).max(80),
});

export const dropshipRouter = router({
  catalog: publicProcedure
    .input(z.object({ query: z.string().max(120).optional(), category: z.string().max(32).optional() }).optional())
    .query(async ({ input }) => ({
      ...(await store.getDropshipCatalogMeta()),
      products: (await attachMediaToProducts(await store.listDropshipProducts(input ?? {}))).map(({ supplierCostCents: _cost, supplierUrl: _url, supplierNotes: _notes, supplierStore: _store, supplierUnit: _unit, ...product }) => product),
    })),
  quoteCrypto: publicProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(10).default(1),
      token: z.enum(CRYPTO_PAYMENT_TOKENS),
    }))
    .query(({ input }) => store.quoteDropshipCrypto(input.sku, input.quantity, input.token)),
  checkout: protectedProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      quantity: z.number().int().min(1).max(10).default(1),
      paymentMethod: z.enum(["stripe", "sky444t", "crypto"]),
      shipping: shippingSchema,
      cryptoToken: z.enum(CRYPTO_PAYMENT_TOKENS).optional(),
      cryptoTxHash: z.string().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.checkoutDropshipOrder({
      userId: ctx.user.id,
      buyerHandle: ctx.user.username || ctx.user.name || `user-${ctx.user.id}`,
      sku: input.sku,
      quantity: input.quantity,
      paymentMethod: input.paymentMethod,
      shipping: input.shipping,
      cryptoToken: input.cryptoToken,
      cryptoTxHash: input.cryptoTxHash,
      origin: ctx.req.headers.origin,
    })),
  adminQueue: adminProcedure.query(async () => store.listAdminDropshipOrders()),
  adminProducts: adminProcedure.query(async () => store.listAdminDropshipProducts()),
  updateProduct: adminProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      hidden: z.boolean().optional(),
      retailPriceCents: z.number().int().min(1).max(10_000_000).optional(),
    }))
    .mutation(async ({ input }) => store.updateDropshipProductAdmin(input)),
  updateFulfillment: adminProcedure
    .input(z.object({
      orderId: z.number().int().positive(),
      status: z.enum(DROPSHIP_FULFILLMENT_STATUSES),
      trackingNumber: z.string().max(80).optional(),
    }))
    .mutation(async ({ input }) => store.updateDropshipFulfillment(input.orderId, input.status, input.trackingNumber)),
  verifyCrypto: adminProcedure
    .input(z.object({ orderId: z.number().int().positive(), approved: z.boolean() }))
    .mutation(async ({ input }) => store.verifyDropshipCryptoPayment(input.orderId, input.approved)),
  updateSupplier: adminProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      supplierUrl: z.string().url().max(500),
      supplierNotes: z.string().max(2000).optional(),
    }))
    .mutation(async ({ input }) => store.updateDropshipSupplierUrl(input.sku, input.supplierUrl, input.supplierNotes)),
  tokenStore: publicProcedure.query(async ({ ctx }) => store.getTokenStorefront(ctx.user?.id ?? null)),
  buyCredits: protectedProcedure
    .input(z.object({
      bundleId: z.string().max(32).optional(),
      quantity: z.number().int().min(1).max(50_000).optional(),
      paymentMethod: z.enum(["stripe", "crypto"]),
      cryptoToken: z.enum(CRYPTO_PAYMENT_TOKENS).optional(),
      cryptoTxHash: z.string().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.purchaseTokenStoreCredits({
      userId: ctx.user.id,
      ...input,
      origin: ctx.req.headers.origin,
    })),
  adminTokenPurchases: adminProcedure.query(async () => store.listAdminTokenStorePurchases()),
  approveTokenPurchase: adminProcedure
    .input(z.object({ purchaseId: z.number().int().positive(), approved: z.boolean() }))
    .mutation(async ({ input }) => store.approveTokenStorePurchase(input.purchaseId, input.approved)),
  aiCredits: protectedProcedure.query(async ({ ctx }) => store.getHopeAiCreditSnapshot(ctx.user.id)),
  aiEconomics: publicProcedure.query(async () => store.getHopeAiUnitEconomics()),
  setAiMargin: adminProcedure
    .input(z.object({ marginMultiplier: z.number().min(1).max(3) }))
    .mutation(async ({ input }) => store.setAiMarginMultiplier(input.marginMultiplier)),
  topUpAi: protectedProcedure
    .input(z.object({ packId: z.enum(["ai-spark", "ai-focus"]) }))
    .mutation(async ({ ctx, input }) => store.topUpAiCreditsFromSky444t(ctx.user.id, input.packId)),
  boardsSocialSinks: publicProcedure.query(() => store.BOARD_SOCIAL_SINKS),
  spendBoardsSocial: protectedProcedure
    .input(z.object({
      sinkId: z.enum(["board-thread-boost", "social-profile-badge"]),
      targetRef: z.string().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.spendBoardsSocialSink(ctx.user.id, input.sinkId, input.targetRef)),
  unifiedProfit: publicProcedure.query(async () => store.getUnifiedProfitBreakdown()),
});
