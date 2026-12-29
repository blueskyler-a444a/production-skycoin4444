import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { calculateProposedMarketplaceSplit } from "@shared/supplier-catalog-policy";
import { listSupplierProfiles } from "@shared/dhgate-shop-imports";
import { CRYPTO_PAYMENT_TOKENS } from "@shared/dropship-catalog";
import { getShopSellable, listShopSellables, relatedShopProducts, SHOP_RETURNS_POLICY } from "@shared/shop-checkout";
import * as store from "./shop-checkout-store";

const shippingSchema = z.object({
  name: z.string().trim().min(1).max(120),
  line1: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(80),
  region: z.string().trim().min(1).max(80),
  postal: z.string().trim().min(1).max(32),
  country: z.string().trim().min(1).max(80),
});

const cartLineSchema = z.object({
  sku: z.string().trim().min(1).max(64),
  quantity: z.number().int().min(1).max(10),
  variant: z.string().trim().max(32).optional(),
});

export const shopCheckoutRouter = router({
  config: publicProcedure.query(() => store.shopCheckoutPublicConfig()),
  product: publicProcedure
    .input(z.object({ sku: z.string().min(1).max(64) }))
    .query(async ({ input }) => {
      const product = getShopSellable(input.sku);
      if (!product) return null;
      return {
        ...product,
        related: relatedShopProducts(input.sku),
        reviews: await store.listShopReviews(input.sku),
        returns: SHOP_RETURNS_POLICY,
      };
    }),
  catalog: publicProcedure.query(() => listShopSellables()),
  quote: publicProcedure
    .input(z.object({
      lines: z.array(cartLineSchema).max(40),
      country: z.string().max(80).optional(),
      region: z.string().max(80).optional(),
    }))
    .query(({ input }) => store.quoteCart(input.lines, { country: input.country, region: input.region })),
  cart: protectedProcedure.query(({ ctx }) => store.getAccountCart(ctx.user.id)),
  saveCart: protectedProcedure
    .input(z.object({ lines: z.array(cartLineSchema).max(40) }))
    .mutation(({ ctx, input }) => store.saveAccountCart(ctx.user.id, input.lines)),
  mergeCart: protectedProcedure
    .input(z.object({ lines: z.array(cartLineSchema).max(40) }))
    .mutation(({ ctx, input }) => store.mergeGuestCartIntoAccount(ctx.user.id, input.lines)),
  checkout: publicProcedure
    .input(z.object({
      email: z.string().trim().email().max(320),
      lines: z.array(cartLineSchema).min(1).max(40),
      shipping: shippingSchema,
      paymentMethod: z.enum(["stripe", "sky444t", "crypto"]),
      cryptoToken: z.enum(CRYPTO_PAYMENT_TOKENS).optional(),
      cryptoTxHash: z.string().max(80).optional(),
    }))
    .mutation(({ ctx, input }) => store.checkoutShopCart({
      userId: ctx.user?.id ?? null,
      buyerHandle: ctx.user?.name || input.email.split("@")[0] || "guest",
      buyerEmail: ctx.user?.email || input.email,
      lines: input.lines,
      shipping: input.shipping,
      paymentMethod: input.paymentMethod,
      cryptoToken: input.cryptoToken,
      cryptoTxHash: input.cryptoTxHash,
      origin: ctx.req.headers.origin,
    })),
  order: publicProcedure
    .input(z.object({
      orderId: z.number().int().positive(),
      token: z.string().max(80).optional(),
      email: z.string().email().max(320).optional(),
    }))
    .query(({ ctx, input }) => store.getShopOrderForViewer({
      orderId: input.orderId,
      userId: ctx.user?.id ?? null,
      guestToken: input.token,
      email: input.email,
    })),
  myOrders: protectedProcedure.query(({ ctx }) => store.listShopOrdersForUser(ctx.user.id)),
  track: publicProcedure
    .input(z.object({ orderId: z.number().int().positive(), email: z.string().email().max(320) }))
    .query(({ input }) => store.trackShopOrder(input)),
  requestDispute: publicProcedure
    .input(z.object({
      orderId: z.number().int().positive(),
      email: z.string().email().max(320),
      reason: z.string().trim().min(8).max(1000),
      token: z.string().max(80).optional(),
    }))
    .mutation(({ ctx, input }) => store.requestShopDispute({
      orderId: input.orderId,
      email: input.email,
      reason: input.reason,
      userId: ctx.user?.id ?? null,
      guestToken: input.token,
    })),
  supplierProfiles: publicProcedure.query(() => listSupplierProfiles()),
  adminDisputes: adminProcedure.query(() => store.listShopDisputes()),
  adminCommission: adminProcedure.query(async () => {
    const { listAdminDropshipOrders } = await import("./dropship-store");
    const orders = (await listAdminDropshipOrders()).orders;
    const itemSubtotalCents = orders.reduce((sum, order) => sum + (order.retailTotalCents ?? 0), 0);
    return {
      ...calculateProposedMarketplaceSplit(itemSubtotalCents),
      note: "Calculation only. 44% admin / 56% supplier is not a payout, escrow, or settlement.",
      suppliers: listSupplierProfiles(),
    };
  }),
  addReview: protectedProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      rating: z.number().int().min(1).max(5),
      body: z.string().trim().min(8).max(1000),
    }))
    .mutation(({ ctx, input }) => store.addShopReview({ userId: ctx.user.id, ...input })),
});
