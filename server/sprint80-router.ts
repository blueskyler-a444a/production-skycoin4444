import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { EASTER_EGG_KEYS, ICEBREAKER_TIP_AMOUNT_SKY444T, SPRINT80_DISCLAIMER, SPEED_DATING_DISCLOSURE, WISHLIST_PRIVACY_DISCLOSURE } from "@shared/sprint80";
import * as dating from "./speed-dating-store";
import * as wishlist from "./wishlist-gifting-store";
import * as goals from "./tip-goal-store";
import * as eggs from "./easter-egg-store";

export const speedDatingRouter = router({
  disclosure: publicProcedure.query(() => ({ disclosure: SPEED_DATING_DISCLOSURE, icebreakerTip: ICEBREAKER_TIP_AMOUNT_SKY444T, disclaimer: SPRINT80_DISCLAIMER })),
  state: protectedProcedure.query(async ({ ctx }) => dating.getSpeedDatingState(ctx.user.id)),
  join: protectedProcedure.mutation(async ({ ctx }) => dating.joinSpeedDatingQueue(ctx.user.id)),
  leave: protectedProcedure.mutation(async ({ ctx }) => dating.leaveSpeedDatingQueue(ctx.user.id)),
  chat: protectedProcedure
    .input(z.object({ roundId: z.number().int().positive(), content: z.string().min(1).max(500) }))
    .mutation(async ({ ctx, input }) => dating.sendSpeedDatingChat(ctx.user.id, input.roundId, input.content)),
  decide: protectedProcedure
    .input(z.object({ roundId: z.number().int().positive(), decision: z.enum(["match", "extend", "next"]) }))
    .mutation(async ({ ctx, input }) => dating.decideSpeedDating(ctx.user.id, input.roundId, input.decision)),
  icebreakerTip: protectedProcedure
    .input(z.object({ roundId: z.number().int().positive(), amount: z.number().int().min(1).max(500).optional() }))
    .mutation(async ({ ctx, input }) => dating.sendIcebreakerTip(ctx.user.id, input.roundId, input.amount ?? ICEBREAKER_TIP_AMOUNT_SKY444T)),
});

export const wishlistRouter = router({
  disclosure: publicProcedure.query(() => ({ disclosure: WISHLIST_PRIVACY_DISCLOSURE, disclaimer: SPRINT80_DISCLAIMER })),
  list: publicProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => wishlist.listWishlist(input.userId)),
  mine: protectedProcedure.query(async ({ ctx }) => wishlist.listWishlist(ctx.user.id)),
  add: protectedProcedure
    .input(z.object({ sku: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => wishlist.addWishlistItem(ctx.user.id, input.sku)),
  remove: protectedProcedure
    .input(z.object({ sku: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => wishlist.removeWishlistItem(ctx.user.id, input.sku)),
  saveShipping: protectedProcedure
    .input(z.object({
      shippingName: z.string().min(1).max(120),
      shippingLine1: z.string().min(1).max(200),
      shippingCity: z.string().min(1).max(80),
      shippingRegion: z.string().min(1).max(80),
      shippingPostal: z.string().min(1).max(32),
      shippingCountry: z.string().min(1).max(80),
    }))
    .mutation(async ({ ctx, input }) => wishlist.saveWishlistShipping(ctx.user.id, input)),
  hasShipping: protectedProcedure.query(async ({ ctx }) => ({ saved: await wishlist.hasPrivateShipping(ctx.user.id) })),
  gift: protectedProcedure
    .input(z.object({
      recipientId: z.number().int().positive(),
      sku: z.string().min(1).max(64),
      paymentMethod: z.enum(["sky444t", "stripe"]).default("sky444t"),
    }))
    .mutation(async ({ ctx, input }) => wishlist.giftWishlistItem({
      buyerId: ctx.user.id,
      recipientId: input.recipientId,
      sku: input.sku,
      paymentMethod: input.paymentMethod,
      origin: typeof ctx.req.headers.origin === "string" ? ctx.req.headers.origin : undefined,
    })),
  myGifts: protectedProcedure.query(async ({ ctx }) => wishlist.listBuyerWishlistGifts(ctx.user.id)),
  adminQueue: adminProcedure.query(async () => wishlist.listAdminWishlistGifts()),
  updateFulfillment: adminProcedure
    .input(z.object({
      orderId: z.number().int().positive(),
      status: z.enum(["pending", "ordered_from_supplier", "shipped", "delivered"]),
    }))
    .mutation(async ({ input }) => wishlist.updateWishlistFulfillment(input.orderId, input.status)),
});

export const tipGoalsRouter = router({
  active: publicProcedure
    .input(z.object({ creatorId: z.number().int().positive() }))
    .query(async ({ input }) => goals.getActiveTipGoal(input.creatorId)),
  list: publicProcedure
    .input(z.object({ creatorId: z.number().int().positive().optional() }).optional())
    .query(async ({ input }) => goals.listTipGoals(input?.creatorId)),
  create: protectedProcedure
    .input(z.object({
      title: z.string().min(3).max(120),
      targetAmount: z.number().int().min(10).max(100_000),
      rewardDescription: z.string().min(3).max(240),
      charityCause: z.string().max(120).optional(),
    }))
    .mutation(async ({ ctx, input }) => goals.createTipGoal({ creatorId: ctx.user.id, ...input })),
  close: protectedProcedure
    .input(z.object({ goalId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => goals.closeTipGoal(ctx.user.id, input.goalId)),
});

const easterEggKeySchema = z.enum(EASTER_EGG_KEYS);

export const easterEggsRouter = router({
  list: publicProcedure.query(async () => eggs.listPublicEasterEggs()),
  get: publicProcedure
    .input(z.object({ eggKey: easterEggKeySchema }))
    .query(async ({ input }) => eggs.getPublicEasterEgg(input.eggKey)),
  unlock: publicProcedure
    .input(z.object({ eggKey: easterEggKeySchema }))
    .mutation(async ({ ctx, input }) => eggs.unlockEasterEgg(input.eggKey, ctx.user?.id ?? null)),
  goodKarma: protectedProcedure
    .input(z.object({ amount: z.number().int().min(1).max(500).default(5) }))
    .mutation(async ({ ctx, input }) => eggs.sendKayleeGoodKarma(ctx.user.id, input.amount)),
  adminList: adminProcedure.query(async () => eggs.listAdminEasterEggs()),
  adminUpdate: adminProcedure
    .input(z.object({
      eggKey: easterEggKeySchema,
      enabled: z.boolean().optional(),
      title: z.string().min(3).max(160).optional(),
      dedication: z.string().min(3).max(2000).optional(),
      kidsNames: z.string().max(240).nullable().optional(),
      customNotes: z.string().max(2000).nullable().optional(),
      badgeLabel: z.string().min(2).max(80).optional(),
      colorPrimary: z.string().max(16).optional(),
      colorSecondary: z.string().max(16).optional(),
      colorAccent: z.string().max(16).optional(),
    }))
    .mutation(async ({ input }) => eggs.updateEasterEgg(input)),
});
