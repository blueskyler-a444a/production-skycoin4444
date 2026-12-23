import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as economy from "./economy-profitability-store";

const simulatorSchema = z.object({
  monthlyVisitors: z.number().int().min(0).max(10_000_000).optional(),
  conversionRateBps: z.number().int().min(0).max(10_000).optional(),
  averageOrderSky444t: z.number().int().min(0).max(100_000).optional(),
  marketplacePlatformBps: z.number().int().min(0).max(3000).optional(),
  marketplaceCharityBps: z.number().int().min(0).max(2000).optional(),
  creatorGrossSky444t: z.number().int().min(0).max(10_000_000).optional(),
  creatorPlatformBps: z.number().int().min(0).max(4000).optional(),
  creatorCharityBps: z.number().int().min(0).max(2000).optional(),
  schoolProSubscribers: z.number().int().min(0).max(1_000_000).optional(),
  schoolCertifications: z.number().int().min(0).max(1_000_000).optional(),
  schoolProPriceSky444t: z.number().int().min(0).max(100_000).optional(),
  schoolCertPriceSky444t: z.number().int().min(0).max(100_000).optional(),
  featuredSlotSales: z.number().int().min(0).max(1000).optional(),
  sinkSpendSky444t: z.number().int().min(1).max(1_000_000).optional(),
  monthlyOpexSky444t: z.number().int().min(0).max(10_000_000).optional(),
  wagerVolumeSky444t: z.number().int().min(1).max(10_000_000).optional(),
}).optional();

export const economyProfitabilityRouter = router({
  dashboard: publicProcedure.input(simulatorSchema).query(async ({ input }) => economy.getEconomyDashboard(input)),
  marketplace: publicProcedure.query(async () => economy.getMarketplaceEconomy()),
  schoolPricing: publicProcedure.query(async ({ ctx }) => economy.getSchoolPricing(ctx.user?.id ?? null)),
  creatorLedger: publicProcedure
    .input(z.object({ creatorId: z.number().int().positive().optional() }).optional())
    .query(async ({ input }) => economy.listCreatorEarnings(input?.creatorId)),
  recentLedger: publicProcedure.query(async () => economy.listRecentLedger()),
  checkoutSchool: protectedProcedure
    .input(z.object({ tierId: z.enum(["core", "pro", "certification"]) }))
    .mutation(async ({ ctx, input }) => economy.checkoutSchoolTier(ctx.user.id, input.tierId, ctx.req.headers.origin)),
  creatorOffer: protectedProcedure
    .input(z.object({
      creatorId: z.number().int().positive(),
      offerId: z.enum(["premium-vod", "premium-stream", "creator-tip", "creator-sub"]),
    }))
    .mutation(async ({ ctx, input }) => economy.recordCreatorOffer({ payerId: ctx.user.id, creatorId: input.creatorId, offerId: input.offerId })),
  spendSink: protectedProcedure
    .input(z.object({ sinkId: z.enum(["cosmetic-badge", "tournament-entry", "listing-boost", "featured-slot", "study-streak"]) }))
    .mutation(async ({ ctx, input }) => economy.spendTokenSink(ctx.user.id, input.sinkId)),
  buyFeaturedSlot: protectedProcedure
    .input(z.object({ slotId: z.string().min(1).max(32), vendorFingerprint: z.string().min(8).max(80) }))
    .mutation(async ({ ctx, input }) => economy.purchaseFeaturedSlot(ctx.user.id, input.slotId, input.vendorFingerprint)),
});
