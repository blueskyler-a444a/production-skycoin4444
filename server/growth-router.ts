import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as store from "./growth-store";
import { ZAP_PRESETS } from "@shared/growth";

export const growthRouter = router({
  referralDashboard: protectedProcedure.query(async ({ ctx }) => store.getReferralDashboard(ctx.user.id)),
  notifications: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(80).optional() }).optional())
    .query(async ({ ctx, input }) => store.listNotifications(ctx.user.id, input?.limit ?? 30)),
  markRead: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => store.markNotificationRead(ctx.user.id, input.id)),
  markAllRead: protectedProcedure.mutation(async ({ ctx }) => store.markAllNotificationsRead(ctx.user.id)),
  pulse: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(40).optional() }).optional())
    .query(async ({ input }) => store.listGlobalPulse(input?.limit ?? 16)),
  zapPresets: publicProcedure.query(() => ({ presets: ZAP_PRESETS })),
  zap: protectedProcedure
    .input(z.object({
      toUserId: z.number().int().positive().nullable().optional(),
      targetType: z.enum(["board", "social", "video", "tutor"]),
      targetId: z.string().min(1).max(64),
      amount: z.number().int().min(1).max(500),
    }))
    .mutation(async ({ ctx, input }) => store.sendZap({ fromUserId: ctx.user.id, ...input })),
  zapTotals: publicProcedure
    .input(z.object({
      targetType: z.enum(["board", "social", "video", "tutor"]),
      targetId: z.string().min(1).max(64),
    }))
    .query(async ({ input }) => store.listZapsForTarget(input.targetType, input.targetId)),
  proStatus: publicProcedure.query(async ({ ctx }) => store.getProStatus(ctx.user?.id ?? null)),
  unlockProSky444t: protectedProcedure
    .input(z.object({ handleFlair: z.string().max(32).optional() }).optional())
    .mutation(async ({ ctx, input }) => store.unlockProWithSky444t(ctx.user.id, input?.handleFlair)),
  unlockProStripe: protectedProcedure.mutation(async ({ ctx }) => {
    const origin = ctx.req.headers.origin;
    return store.createProStripeCheckout(ctx.user.id, typeof origin === "string" ? origin : undefined);
  }),
  confirmProStripeTest: protectedProcedure.mutation(async ({ ctx }) => store.confirmProStripeTest(ctx.user.id)),
  setProFlair: protectedProcedure
    .input(z.object({ handleFlair: z.string().min(1).max(32) }))
    .mutation(async ({ ctx, input }) => store.setProFlair(ctx.user.id, input.handleFlair)),
  hopeCredits: protectedProcedure.query(async ({ ctx }) => store.getHopeAiCredits(ctx.user.id)),
  buyHopeCredits: protectedProcedure
    .input(z.object({ packId: z.enum(["spark", "focus", "studio"]) }))
    .mutation(async ({ ctx, input }) => store.buyHopeAiCredits(ctx.user.id, input.packId)),
  charityMilestones: publicProcedure.query(async () => store.getCharityMilestones()),
});
