import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";

const unpublished = () => {
  throw new TRPCError({
    code: "PRECONDITION_FAILED",
    message: "Gamification rewards are unpublished while financial features stay disabled",
  });
};

export const gamificationRouter = router({
  achievements: router({
    list: protectedProcedure.query(async () => []),
  }),

  leaderboard: router({
    global: protectedProcedure
      .input(z.object({ period: z.enum(["daily", "weekly", "monthly", "allTime"]), limit: z.number().default(50) }))
      .query(async () => []),
  }),

  missions: router({
    daily: protectedProcedure.query(async () => []),
    weekly: protectedProcedure.query(async () => []),
    complete: protectedProcedure.input(z.object({ missionId: z.string() })).mutation(unpublished),
  }),

  shop: router({
    items: protectedProcedure.query(async () => []),
    purchase: protectedProcedure
      .input(z.object({ itemId: z.string(), costType: z.enum(["xp", "tokens"]) }))
      .mutation(unpublished),
  }),

  streaks: router({
    current: protectedProcedure.query(async () => ({
      dailyLoginStreak: 0,
      missionStreak: 0,
      votingStreak: 0,
      tradingStreak: 0,
    })),
  }),

  summary: protectedProcedure.query(async () => ({
    unpublished: true,
    totalXp: 0,
    totalTokens: 0,
  })),

  stats: router({
    overview: protectedProcedure.query(async () => ({
      totalXp: 0,
      level: 1,
      nextLevelXp: 0,
      totalTokens: 0,
      achievements: 0,
      streakDays: 0,
    })),
  }),

  getState: protectedProcedure.query(async ({ ctx }) => ({
    userId: ctx.user.id,
    level: 1,
    xp: 0,
    tokens: 0,
    achievements: 0,
    streakDays: 0,
    unpublished: true,
  })),

  recordLogin: protectedProcedure.mutation(unpublished),

  getBattlePass: protectedProcedure.query(async () => ({
    season: 0,
    level: 0,
    progress: 0,
    tiers: 0,
    rewards: [],
    unpublished: true,
  })),

  claimTier: protectedProcedure.input(z.object({ tier: z.number() })).mutation(unpublished),

  getSpinPrizes: protectedProcedure.query(async () => []),

  spin: protectedProcedure.mutation(unpublished),
});
