import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { LEADERBOARD_TABS, isLeaderboardTab } from "@shared/habit-loops";
import * as store from "./habit-loops-store";

const tabSchema = z.enum(["donors", "tippers", "gamers", "hosts"]);

export const activityRouter = router({
  getLiveTicker: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(30).optional() }).optional())
    .query(async ({ input }) => store.getLiveTicker(input?.limit ?? 16)),
  congratulate: protectedProcedure
    .input(z.object({ tickerId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => store.congratulateTickerItem(ctx.user.id, input.tickerId)),
});

export const rewardsRouter = router({
  getDailyWheel: publicProcedure.query(async ({ ctx }) => store.getDailyWheelStatus(ctx.user?.id ?? null)),
  spinDailyWheel: protectedProcedure.mutation(async ({ ctx }) => store.spinDailyWheel(ctx.user.id)),
  getStreakChests: publicProcedure.query(async ({ ctx }) => store.getStreakChests(ctx.user?.id ?? null)),
  claimStreakChest: protectedProcedure
    .input(z.object({ day: z.number().int().min(1).max(7) }))
    .mutation(async ({ ctx, input }) => store.claimStreakChest(ctx.user.id, input.day)),
  buyStreakFreeze: protectedProcedure.mutation(async ({ ctx }) => store.buyStreakFreeze(ctx.user.id)),
  syncLoginStreak: protectedProcedure.mutation(async ({ ctx }) => store.syncLoginStreak(ctx.user.id)),
  inventory: protectedProcedure.query(async ({ ctx }) => store.getDailyWheelStatus(ctx.user.id)),
});

export const leaderboardsRouter = router({
  tabs: publicProcedure.query(() => LEADERBOARD_TABS),
  weekly: publicProcedure
    .input(z.object({ tab: tabSchema.default("donors") }).optional())
    .query(async ({ input }) => store.getWeeklyLeaderboard(input?.tab ?? "donors")),
  me: protectedProcedure
    .input(z.object({ tab: tabSchema.default("donors") }).optional())
    .query(async ({ ctx, input }) => store.getMyLeaderboardStanding(ctx.user.id, input?.tab ?? "donors")),
  profileBadges: publicProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => store.getProfileFrameBadges(input.userId)),
});

export const charityBossProcedures = {
  getBossGoal: publicProcedure.query(async () => store.getBossGoal()),
  contributeToBossGoal: protectedProcedure
    .input(z.object({ amount: z.number().int().min(1).max(100_000) }))
    .mutation(async ({ ctx, input }) => store.contributeToBossGoal(ctx.user.id, input.amount)),
  adminSetBossGoal: adminProcedure
    .input(z.object({
      targetSky444t: z.number().int().min(1).max(10_000_000).optional(),
      contributedSky444t: z.number().int().min(0).max(10_000_000).optional(),
      causeId: z.string().min(1).max(32).optional(),
      causeLabel: z.string().min(1).max(80).optional(),
      unlocked: z.boolean().optional(),
      adminNote: z.string().max(240).optional(),
    }))
    .mutation(async ({ input }) => store.adminSetBossGoal(input)),
};

export function parseLeaderboardTab(value: string) {
  return isLeaderboardTab(value) ? value : "donors";
}
