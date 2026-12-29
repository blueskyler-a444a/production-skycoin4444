import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getMemeCoinSnapshot, getMemeTicker } from "./meme-coin-prices";
import {
  createMemePayment,
  createMemeShopCheckout,
  createPriceAlert,
  getMemePayment,
  listAdminMemeOrders,
  listPriceAlerts,
  memePaymentOptions,
  memeTipLeaderboard,
  refreshMemePayment,
} from "./meme-coin-store";
import { MEME_COIN_DISCLAIMER } from "@shared/meme-coins";

const coinSchema = z.enum(["doge", "trump", "sky444t"]);
const payableSchema = z.enum(["doge", "trump"]);
const rangeSchema = z.enum(["1", "7", "30"]);

export const memeCoinsRouter = router({
  ticker: publicProcedure.query(() => getMemeTicker()),
  snapshot: publicProcedure
    .input(z.object({ coin: coinSchema, range: rangeSchema.default("1") }))
    .query(({ input }) => getMemeCoinSnapshot(input.coin, input.range)),
  paymentOptions: publicProcedure.query(() => memePaymentOptions()),
  disclaimer: publicProcedure.query(() => ({ disclaimer: MEME_COIN_DISCLAIMER })),
  createPayment: protectedProcedure
    .input(z.object({
      coin: payableSchema,
      usdCents: z.number().int().min(1).max(1_000_000),
      purpose: z.enum(["shop", "dropship", "tip"]),
      purposeRef: z.string().min(1).max(64),
    }))
    .mutation(({ ctx, input }) => createMemePayment({ userId: ctx.user.id, ...input })),
  checkoutShop: protectedProcedure
    .input(z.object({
      coin: payableSchema,
      usdCents: z.number().int().min(1).max(1_000_000),
      cart: z.array(z.object({
        sku: z.string().max(64),
        quantity: z.number().int().min(1).max(20),
        title: z.string().max(160).optional(),
      })).max(40),
    }))
    .mutation(({ ctx, input }) => createMemeShopCheckout({ userId: ctx.user.id, ...input })),
  payment: protectedProcedure
    .input(z.object({ publicId: z.string().min(8).max(32) }))
    .query(({ ctx, input }) => getMemePayment(input.publicId, ctx.user.id)),
  refreshPayment: protectedProcedure
    .input(z.object({ publicId: z.string().min(8).max(32) }))
    .mutation(({ input }) => refreshMemePayment(input.publicId)),
  createTip: protectedProcedure
    .input(z.object({
      coin: payableSchema,
      usdCents: z.number().int().min(50).max(100_000),
      recipientId: z.number().int().positive(),
    }))
    .mutation(({ ctx, input }) => createMemePayment({
      userId: ctx.user.id,
      coin: input.coin,
      usdCents: input.usdCents,
      purpose: "tip",
      purposeRef: String(input.recipientId),
    })),
  createAlert: protectedProcedure
    .input(z.object({
      coin: payableSchema,
      direction: z.enum(["above", "below"]),
      targetUsd: z.number().positive().max(1_000_000),
    }))
    .mutation(({ ctx, input }) => createPriceAlert({ userId: ctx.user.id, ...input })),
  alerts: protectedProcedure.query(({ ctx }) => listPriceAlerts(ctx.user.id)),
  tipLeaderboard: publicProcedure.query(() => memeTipLeaderboard()),
  adminQueue: adminProcedure.query(() => listAdminMemeOrders()),
});
