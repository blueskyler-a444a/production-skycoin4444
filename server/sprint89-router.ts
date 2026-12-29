import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { GUEST_PLAY_GAMES } from "@shared/guest-play";
import { ROULETTE_BET_TYPES } from "@shared/guest-roulette";
import * as guestPlay from "./guest-play-store";
import { rateLimiter } from "./scaling-config";
import * as guestCasino from "./guest-casino-store";
import * as guestOriginals from "./guest-originals-store";

const tokenSchema = z.string().min(20).max(512);
const clientSeedSchema = z.string().max(64).regex(/^[A-Za-z0-9._:-]+$/, "Client seed contains unsupported characters.");

function guestStartKey(req: { ip?: string; headers?: Record<string, unknown> }) {
  const forwarded = req.headers?.["x-forwarded-for"];
  const raw = typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() : "";
  return raw || req.ip || "unknown";
}

export const guestPlayRouter = router({
  start: publicProcedure
    .input(z.object({ token: tokenSchema.optional(), clientSeed: clientSeedSchema.optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const limited = rateLimiter.check(`guest-start:${guestStartKey(ctx.req)}`, "api:guest.start");
      if (!limited.allowed) {
        const seconds = Math.max(1, Math.ceil((limited.retryAfterMs ?? 1000) / 1000));
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Guest play is cooling down. Try again in ${seconds} second${seconds === 1 ? "" : "s"}.` });
      }
      return guestPlay.startGuestPlay(input?.token, input?.clientSeed);
    }),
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
      clientSeed: clientSeedSchema.optional(),
    }))
    .mutation(async ({ input }) => guestPlay.playGuestGame(input)),
  startCrash: publicProcedure
    .input(z.object({
      token: tokenSchema,
      wager: z.number().int().min(1).max(50),
      autoCashout: z.number().min(1.01).max(100).optional(),
      clientSeed: clientSeedSchema.optional(),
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
      clientSeed: clientSeedSchema.optional(),
    }))
    .mutation(async ({ input }) => guestPlay.dealGuestBlackjack(input)),
  actBlackjack: publicProcedure
    .input(z.object({
      token: tokenSchema,
      action: z.enum(["hit", "stand", "double", "split"]),
    }))
    .mutation(async ({ input }) => guestPlay.actGuestBlackjack(input)),
  resetBlackjack: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestPlay.resetGuestBlackjack(input.token)),
  refillChips: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestPlay.refillGuestPlayChips(input.token)),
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
  casinoState: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .query(async ({ input }) => guestCasino.getGuestCasinoState(input.token)),
  lobby: publicProcedure.query(async () => guestCasino.getCasinoLobby()),
  dealVideoPoker: publicProcedure
    .input(z.object({
      token: tokenSchema,
      wager: z.number().int().min(1).max(50),
      clientSeed: clientSeedSchema.optional(),
    }))
    .mutation(async ({ input }) => guestCasino.dealGuestVideoPoker(input)),
  drawVideoPoker: publicProcedure
    .input(z.object({
      token: tokenSchema,
      held: z.array(z.boolean()).length(5),
    }))
    .mutation(async ({ input }) => guestCasino.drawGuestVideoPoker(input)),
  collectVideoPoker: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestCasino.collectGuestVideoPoker(input)),
  doubleVideoPoker: publicProcedure
    .input(z.object({
      token: tokenSchema,
      guess: z.enum(["red", "black"]),
    }))
    .mutation(async ({ input }) => guestCasino.doubleGuestVideoPoker(input)),
  spinRoulette: publicProcedure
    .input(z.object({
      token: tokenSchema,
      clientSeed: clientSeedSchema.optional(),
      bets: z.array(z.object({
        type: z.enum(ROULETTE_BET_TYPES),
        amount: z.number().int().min(1).max(50),
        numbers: z.array(z.number().int().min(0).max(36)).max(6).optional(),
        index: z.number().int().min(1).max(3).optional(),
      })).min(1).max(24),
    }))
    .mutation(async ({ input }) => guestCasino.spinGuestRoulette(input)),
  spinSlots: publicProcedure
    .input(z.object({
      token: tokenSchema,
      wager: z.number().int().min(1).max(50),
      reels: z.union([z.literal(3), z.literal(5)]).optional(),
      skin: z.string().max(32).optional(),
      clientSeed: clientSeedSchema.optional(),
    }))
    .mutation(async ({ input }) => guestCasino.spinGuestSlots(input)),
  joinTournament: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestCasino.joinGuestTournament(input)),
  tournament: publicProcedure
    .input(z.object({ token: tokenSchema.optional() }).optional())
    .query(async ({ input }) => guestCasino.getGuestTournament(input?.token)),
  startMines: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), mineCount: z.number().int().min(1).max(24), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.startGuestMines(input)),
  revealMine: publicProcedure
    .input(z.object({ token: tokenSchema, tile: z.number().int().min(0).max(24) }))
    .mutation(async ({ input }) => guestOriginals.revealGuestMine(input)),
  cashoutMines: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestOriginals.cashoutGuestMines(input)),
  playLimbo: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), target: z.number().min(1.01).max(1000), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.playGuestLimbo(input)),
  startHilo: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.startGuestHiLo(input)),
  guessHilo: publicProcedure
    .input(z.object({ token: tokenSchema, guess: z.enum(["higher", "lower"]) }))
    .mutation(async ({ input }) => guestOriginals.guessGuestHiLo(input)),
  cashoutHilo: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestOriginals.cashoutGuestHiLo(input)),
  playKeno: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), picks: z.array(z.number().int().min(1).max(40)).min(1).max(10), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.playGuestKeno(input)),
  startTowers: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), difficulty: z.enum(["easy", "medium", "hard"]).optional(), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.startGuestTowers(input)),
  climbTowers: publicProcedure
    .input(z.object({ token: tokenSchema, tile: z.number().int().min(0).max(3) }))
    .mutation(async ({ input }) => guestOriginals.climbGuestTowers(input)),
  cashoutTowers: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => guestOriginals.cashoutGuestTowers(input)),
  playWheel: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), risk: z.enum(["low", "medium", "high"]).optional(), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.playGuestWheel(input)),
  playDiamonds: publicProcedure
    .input(z.object({ token: tokenSchema, wager: z.number().int().min(1).max(50), clientSeed: clientSeedSchema.optional() }))
    .mutation(async ({ input }) => guestOriginals.playGuestDiamonds(input)),
});
