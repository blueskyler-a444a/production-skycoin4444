import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { GUEST_PLAY_GAMES } from "@shared/guest-play";
import * as guestPlay from "./guest-play-store";

const tokenSchema = z.string().min(20).max(512);

export const guestPlayRouter = router({
  start: publicProcedure
    .input(z.object({ token: tokenSchema.optional(), clientSeed: z.string().max(64).optional() }).optional())
    .mutation(async ({ input }) => guestPlay.startGuestPlay(input?.token, input?.clientSeed)),
  state: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .query(async ({ input }) => guestPlay.getGuestPlayState(input.token)),
  setLimits: publicProcedure
    .input(z.object({
      token: tokenSchema,
      dailyCap: z.number().int().min(20).max(500).optional(),
      sessionMinutes: z.number().int().min(5).max(120).optional(),
    }))
    .mutation(async ({ input }) => guestPlay.setGuestPlayLimits(input.token, input)),
  play: publicProcedure
    .input(z.object({
      token: tokenSchema,
      game: z.enum(GUEST_PLAY_GAMES),
      wager: z.number().int().min(0).max(50).optional(),
      pick: z.string().max(24).optional(),
      risk: z.string().max(16).optional(),
      rows: z.number().int().min(8).max(16).optional(),
      cashoutAt: z.number().min(1.01).max(100).optional(),
      clientSeed: z.string().max(64).optional(),
    }))
    .mutation(async ({ input }) => guestPlay.playGuestGame(input)),
  startCrash: publicProcedure
    .input(z.object({
      token: tokenSchema,
      wager: z.number().int().min(1).max(50),
      autoCashout: z.number().min(1.01).max(100).optional(),
      clientSeed: z.string().max(64).optional(),
    }))
    .mutation(async ({ input }) => guestPlay.startGuestCrash(input)),
  cashOutCrash: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestPlay.cashOutGuestCrash(input.token)),
  crashState: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .query(async ({ input }) => guestPlay.getGuestCrashState(input.token)),
  dealBlackjack: publicProcedure
    .input(z.object({
      token: tokenSchema,
      wager: z.number().int().min(1).max(50),
      clientSeed: z.string().max(64).optional(),
    }))
    .mutation(async ({ input }) => guestPlay.dealGuestBlackjack(input)),
  actBlackjack: publicProcedure
    .input(z.object({
      token: tokenSchema,
      action: z.enum(["hit", "stand", "double", "split"]),
    }))
    .mutation(async ({ input }) => guestPlay.actGuestBlackjack(input)),
  ticker: publicProcedure.query(async () => guestPlay.listGuestPlayTicker()),
  leaderboard: publicProcedure.query(async () => guestPlay.listGuestPlayLeaderboard()),
  jackpot: publicProcedure.query(async () => guestPlay.getGuestPlayJackpot()),
  history: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .query(async ({ input }) => guestPlay.listGuestPlayHistory(input.token)),
  verify: publicProcedure
    .input(z.object({
      serverSeed: z.string().min(8).max(128),
      serverSeedHash: z.string().min(8).max(128),
      clientSeed: z.string().min(1).max(64),
      nonce: z.number().int().min(1).max(1_000_000),
    }))
    .query(async ({ input }) => guestPlay.verifyGuestPlayRound(input)),
  migrateProgress: protectedProcedure
    .input(z.object({ token: tokenSchema.optional() }).optional())
    .mutation(async ({ ctx, input }) => guestPlay.migrateGuestPlayProgress(ctx.user.id, input?.token)),
});
