import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  cheerCharityBot,
  getCharityBotEnabled,
  getCharityBotLive,
  listCharityBotHistory,
  setCharityBotEnabled,
  startCharityBotHand,
  tipCharityBotImpact,
  verifyCharityBotHand,
  voteCharityBotPlay,
} from "./charity-bot-store";
import { getPulsePresence } from "./services/skyPulseStore";
import { charityBotSchedulerState } from "./charity-bot-scheduler";

export const sprint100Router = router({
  live: publicProcedure.query(async ({ ctx }) => getCharityBotLive(ctx.user?.id ?? null)),
  history: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(40).default(16) }).optional())
    .query(async ({ input }) => listCharityBotHistory(input?.limit ?? 16)),
  verify: publicProcedure
    .input(z.object({ handId: z.number().int().positive() }))
    .query(({ input }) => verifyCharityBotHand(input.handId)),
  presence: publicProcedure.query(() => ({ posting: getPulsePresence() })),
  cheer: publicProcedure.mutation(async () => cheerCharityBot()),
  vote: protectedProcedure
    .input(z.object({ action: z.enum(["hit", "stand"]) }))
    .mutation(async ({ ctx, input }) => {
      const result = await voteCharityBotPlay(ctx.user.id, input.action);
      if (!result.success) throw new TRPCError({ code: "BAD_REQUEST", message: result.error });
      return result;
    }),
  tipImpact: protectedProcedure
    .input(z.object({ points: z.number().int().min(1).max(5).default(1) }))
    .mutation(async ({ ctx, input }) => {
      const result = await tipCharityBotImpact(ctx.user.id, input.points);
      if (!result.success) throw new TRPCError({ code: "BAD_REQUEST", message: result.error });
      return result;
    }),
  adminStatus: adminProcedure.query(async () => ({
    enabled: await getCharityBotEnabled(),
    envDefault: process.env.ENABLE_CHARITY_BOT === "true",
    scheduler: charityBotSchedulerState(),
    live: await getCharityBotLive(),
  })),
  adminUpdate: adminProcedure
    .input(z.object({ enabled: z.boolean() }))
    .mutation(async ({ input }) => setCharityBotEnabled(input.enabled)),
  adminDealNow: adminProcedure.mutation(async () => startCharityBotHand()),
});
