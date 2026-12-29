import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { HOPE_ASSISTANT_MODES, HOPE_MODE_DISCLAIMER, HOPE_SPECIALIZED_MODES } from "@shared/hope-ai-modes";
import { TRANSLATE_LOCALES } from "@shared/sprint83-translation";
import { FLASH_DROP_DISCLAIMER, GROUP_BUY_TIERS } from "@shared/sprint83-flash-drops";
import { CREATOR_STUDIO_DISCLAIMER } from "@shared/creator-studio";
import * as store from "./sprint83-store";

export const sprint83Router = router({
  catalog: publicProcedure.query(async ({ ctx }) => ({
    flash: await store.listFlashDrops(),
    groups: await store.listGroupBuys(ctx.user?.id ?? null),
    tiers: GROUP_BUY_TIERS,
    disclaimer: FLASH_DROP_DISCLAIMER,
  })),
  flashDrops: publicProcedure.query(() => store.listFlashDrops()),
  checkoutFlashDrop: protectedProcedure
    .input(z.object({
      dropId: z.number().int().positive(),
      paymentMethod: z.enum(["sky444t", "stripe"]),
      origin: z.string().max(200).optional(),
    }))
    .mutation(({ ctx, input }) => store.checkoutFlashDrop({
      userId: ctx.user.id,
      dropId: input.dropId,
      paymentMethod: input.paymentMethod,
      origin: typeof ctx.req.headers.origin === "string" ? ctx.req.headers.origin : input.origin,
    })),
  groupBuys: publicProcedure.query(({ ctx }) => store.listGroupBuys(ctx.user?.id ?? null)),
  groupBuyByInvite: publicProcedure
    .input(z.object({ inviteCode: z.string().min(4).max(24) }))
    .query(({ ctx, input }) => store.getGroupBuyByInvite(input.inviteCode, ctx.user?.id ?? null)),
  joinGroupBuy: protectedProcedure
    .input(z.object({ groupBuyId: z.number().int().positive() }))
    .mutation(({ ctx, input }) => store.joinGroupBuy(ctx.user.id, input.groupBuyId)),
  checkoutGroupBuy: protectedProcedure
    .input(z.object({ groupBuyId: z.number().int().positive() }))
    .mutation(({ ctx, input }) => store.checkoutGroupBuy(ctx.user.id, input.groupBuyId)),
  adminFlashOrders: adminProcedure.query(() => store.listAdminFlashDropOrders()),
  updateFlashFulfillment: adminProcedure
    .input(z.object({
      orderId: z.number().int().positive(),
      status: z.enum(["pending", "packed", "shipped", "delivered"]),
    }))
    .mutation(({ input }) => store.updateFlashDropFulfillment(input.orderId, input.status)),

  hopeModes: publicProcedure.query(() => ({
    modes: HOPE_SPECIALIZED_MODES,
    ids: HOPE_ASSISTANT_MODES,
    charityBps: 1000,
    disclaimer: HOPE_MODE_DISCLAIMER,
  })),

  translateLocales: publicProcedure.query(() => ({ locales: TRANSLATE_LOCALES })),

  studio: protectedProcedure.query(({ ctx }) => store.getCreatorStudio(ctx.user.id)),
  studioPublicPreview: publicProcedure.query(() => ({
    disclaimer: CREATOR_STUDIO_DISCLAIMER,
    sources: ["universal-tips", "vip-clubs", "wishlist-gifts", "date-raffles", "bounties"],
  })),
  saveStudioSettings: protectedProcedure
    .input(z.object({
      tipGoalSky444t: z.number().int().min(1).max(100_000).optional(),
      vipClubEnabled: z.boolean().optional(),
      vipClubPriceSky444t: z.number().int().min(1).max(10_000).optional(),
      impactCardNote: z.string().max(280).optional(),
    }))
    .mutation(({ ctx, input }) => store.saveCreatorStudioSettings(ctx.user.id, input)),
  exportStudioCsv: protectedProcedure.query(async ({ ctx }) => {
    const studio = await store.getCreatorStudio(ctx.user.id);
    return { csv: studio.csv, filename: `creator-studio-${ctx.user.id}.csv`, disclaimer: CREATOR_STUDIO_DISCLAIMER };
  }),
});
