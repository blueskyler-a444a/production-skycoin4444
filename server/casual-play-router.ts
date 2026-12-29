import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { CASUAL_GAME_IDS, CASUAL_GAMES, CASUAL_PLAY_DISCLAIMER, dailyChallengeSeed, pickDailyTrivia, publicTriviaItem } from "@shared/casual-play";
import { utcDayStamp } from "@shared/gaming-fairness";
import {
  getCasualProfile,
  listCasualLeaderboard,
  refillCasualDemoChips,
  resolveCasualIdentity,
  startCasualGuest,
  startCasualRun,
  submitCasualScore,
} from "./casual-play-store";

const gameIdSchema = z.enum(CASUAL_GAME_IDS);

function identityOrThrow(input: { userId?: number | null; displayName?: string | null; guestToken?: string | null }) {
  const identity = resolveCasualIdentity(input);
  if ("error" in identity) throw new TRPCError({ code: "BAD_REQUEST", message: identity.error });
  return identity;
}

export const casualPlayRouter = router({
  catalog: publicProcedure.query(() => ({
    games: CASUAL_GAMES,
    disclaimer: CASUAL_PLAY_DISCLAIMER,
    dayStamp: utcDayStamp(),
    dailySeeds: Object.fromEntries(CASUAL_GAMES.map((game) => [game.id, dailyChallengeSeed(game.id)])),
  })),
  startGuest: publicProcedure.mutation(() => startCasualGuest()),
  dailyTrivia: publicProcedure.query(() => pickDailyTrivia().map(publicTriviaItem)),
  startRun: publicProcedure
    .input(z.object({
      gameId: gameIdSchema,
      daily: z.boolean().optional(),
      guestToken: z.string().min(20).max(512).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const identity = identityOrThrow({
        userId: ctx.user?.id ?? null,
        displayName: ctx.user?.name ?? ctx.user?.username ?? null,
        guestToken: input.guestToken,
      });
      return startCasualRun({ gameId: input.gameId, daily: input.daily, identity });
    }),
  submitScore: publicProcedure
    .input(z.object({
      runId: z.string().min(8).max(64),
      score: z.number().int().min(0).max(1_000_000),
      durationMs: z.number().int().min(0).max(3_600_000),
      combo: z.number().int().min(0).max(10_000),
      moves: z.number().int().min(0).max(100_000),
      guestToken: z.string().min(20).max(512).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const identity = identityOrThrow({
        userId: ctx.user?.id ?? null,
        displayName: ctx.user?.name ?? ctx.user?.username ?? null,
        guestToken: input.guestToken,
      });
      const result = await submitCasualScore({ ...input, identity });
      if (!result.success) throw new TRPCError({ code: "BAD_REQUEST", message: result.message });
      return result;
    }),
  leaderboard: publicProcedure
    .input(z.object({
      gameId: gameIdSchema,
      period: z.enum(["daily", "weekly", "all"]).default("daily"),
      limit: z.number().int().min(1).max(50).optional(),
    }))
    .query(({ input }) => listCasualLeaderboard(input)),
  profile: publicProcedure
    .input(z.object({ guestToken: z.string().min(20).max(512).optional() }).optional())
    .query(async ({ ctx, input }) => {
      if (!ctx.user && !input?.guestToken) return getCasualProfile(null);
      const identity = resolveCasualIdentity({
        userId: ctx.user?.id ?? null,
        displayName: ctx.user?.name ?? null,
        guestToken: input?.guestToken,
      });
      if ("error" in identity) return getCasualProfile(null);
      return getCasualProfile(identity);
    }),
  refillDemoChips: publicProcedure
    .input(z.object({ guestToken: z.string().min(20).max(512).optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const identity = identityOrThrow({
        userId: ctx.user?.id ?? null,
        displayName: ctx.user?.name ?? ctx.user?.username ?? null,
        guestToken: input?.guestToken,
      });
      return refillCasualDemoChips(identity);
    }),
  claimHint: protectedProcedure.query(() => ({
    message: "Signed-in Quick Play rewards stay rate-limited sandbox SKY444T and charity XP.",
  })),
});
