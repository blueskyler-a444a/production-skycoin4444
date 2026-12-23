import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { PUSH_PREF_KEYS } from "@shared/web-push";
import * as guest from "./guest-sandbox-store";
import * as quests from "./starter-quest-store";
import * as push from "./web-push-store";

export const guestSandboxRouter = router({
  start: publicProcedure
    .input(z.object({ token: z.string().max(512).optional() }).optional())
    .mutation(async ({ input }) => guest.startGuestSandbox(input?.token)),
  state: publicProcedure
    .input(z.object({ token: z.string().min(20).max(512) }))
    .query(async ({ input }) => guest.getGuestSandboxState(input.token)),
  spin: publicProcedure
    .input(z.object({ token: z.string().min(20).max(512) }))
    .mutation(async ({ input }) => guest.playGuestDemoSpin(input.token)),
  claimWelcomeBonus: protectedProcedure
    .input(z.object({ token: z.string().max(512).optional() }).optional())
    .mutation(async ({ ctx, input }) => guest.claimGuestWelcomeBonus(ctx.user.id, input?.token)),
});

export const starterQuestsRouter = router({
  getStarterProgress: publicProcedure.query(async ({ ctx }) => quests.getStarterProgress(ctx.user?.id ?? null)),
  claimStarterStep: protectedProcedure
    .input(z.object({ stepId: z.string().min(1).max(32) }))
    .mutation(async ({ ctx, input }) => quests.claimStarterStep(ctx.user.id, input.stepId)),
  noteVisit: protectedProcedure
    .input(z.object({ surface: z.enum(["dating", "gaming", "boards", "social"]) }))
    .mutation(async ({ ctx, input }) => {
      if (input.surface === "dating") await quests.noteStarterDating(ctx.user.id);
      return quests.getStarterProgress(ctx.user.id);
    }),
});

export const sprint75NotificationsRouter = {
  registerPushSubscription: protectedProcedure
    .input(z.object({
      endpoint: z.string().min(12).max(2048),
      p256dh: z.string().min(8).max(256),
      auth: z.string().min(8).max(256),
      userAgent: z.string().max(320).optional(),
    }))
    .mutation(async ({ ctx, input }) => push.registerPushSubscription({ userId: ctx.user.id, ...input })),
  unregisterPushSubscription: protectedProcedure
    .input(z.object({ endpoint: z.string().min(12).max(2048) }))
    .mutation(async ({ ctx, input }) => push.unregisterPushSubscription(ctx.user.id, input.endpoint)),
  getPushStatus: protectedProcedure.query(async ({ ctx }) => push.getPushStatus(ctx.user.id)),
  sendTestPush: protectedProcedure.mutation(async ({ ctx }) => push.sendTestPush(ctx.user.id)),
  setPushPrefs: protectedProcedure
    .input(z.object({
      tips: z.boolean().optional(),
      dms: z.boolean().optional(),
      calls: z.boolean().optional(),
      dating: z.boolean().optional(),
      boards: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => push.setPushPrefs(ctx.user.id, input)),
  pushPrefKeys: publicProcedure.query(() => PUSH_PREF_KEYS),
};
