import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as store from "./engagement-store";

export const engagementRouter = router({
  hud: publicProcedure.query(async ({ ctx }) => store.getEngagementHud(ctx.user?.id ?? null)),
  heartbeat: protectedProcedure.mutation(async ({ ctx }) => store.heartbeatDailySignIn(ctx.user.id)),
  quests: publicProcedure.query(async ({ ctx }) => store.getDailyQuests(ctx.user?.id ?? null)),
  claimQuest: protectedProcedure
    .input(z.object({ questId: z.string().min(1).max(32) }))
    .mutation(async ({ ctx, input }) => store.claimDailyQuest(ctx.user.id, input.questId)),
  ticker: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(30).optional() }).optional())
    .query(async ({ input }) => store.listActivityTicker(input?.limit ?? 12)),
  leaderboard: publicProcedure
    .input(z.object({ kind: z.enum(["xp", "streak", "charity"]).default("xp") }).optional())
    .query(async ({ input }) => store.getEngagementLeaderboard(input?.kind ?? "xp")),
});
