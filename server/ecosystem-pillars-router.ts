import { isFinancialSandboxEnabled } from "@shared/sky444t-treasury";
import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { SUPER_SHOP_CATEGORIES } from "@shared/super-shop-catalog";
import { CHARITY_CAUSES, IMPACT_GAMES, LANGUAGE_PAIRS, LANGUAGE_PROMPTS, LANGUAGE_ROOMS } from "@shared/ecosystem-impact";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import * as store from "./ecosystem-pillars-store";
import * as db from "./db";

const sortSchema = z.enum(["featured", "price_asc", "price_desc", "trust", "charity"]);

export const ecosystemPillarsRouter = router({
  treasury: publicProcedure.query(async ({ ctx }) => store.getTreasurySnapshot(ctx.user?.id ?? null)),
  grantStarter: protectedProcedure.mutation(async ({ ctx }) => store.grantSandboxStarter(ctx.user.id)),
  award: protectedProcedure
    .input(z.object({
      reason: z.enum(["socialPost", "socialEngage", "videoUpload", "liveParticipate", "languagePractice", "gamingMilestone"]),
      ref: z.string().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.awardSky444t(ctx.user.id, input.reason, input.ref)),

  shopCatalog: publicProcedure
    .input(z.object({
      query: z.string().max(120).optional(),
      category: z.string().max(64).optional(),
      sort: sortSchema.optional(),
    }).optional())
    .query(async ({ input }) => ({
      categories: SUPER_SHOP_CATEGORIES,
      products: await store.listSuperShopProducts(input ?? {}),
      financialSandboxEnabled: isFinancialSandboxEnabled(),
      token: SKY444T_TOKEN,
    })),
  shopProduct: publicProcedure
    .input(z.object({ sku: z.string().min(1).max(64) }))
    .query(async ({ input }) => store.getSuperShopProduct(input.sku)),
  cart: protectedProcedure.query(async ({ ctx }) => store.getCart(ctx.user.id)),
  addToCart: protectedProcedure
    .input(z.object({ sku: z.string().min(1).max(64), quantity: z.number().int().min(1).max(20).default(1) }))
    .mutation(async ({ ctx, input }) => store.addToCart(ctx.user.id, input.sku, input.quantity)),
  clearCart: protectedProcedure.mutation(async ({ ctx }) => store.clearCart(ctx.user.id)),
  checkout: protectedProcedure.mutation(async ({ ctx }) => store.checkoutSandboxCart(ctx.user.id)),

  impact: publicProcedure.query(async () => store.getImpactSummary()),
  causes: publicProcedure.query(() => CHARITY_CAUSES),
  allocateImpact: protectedProcedure
    .input(z.object({ causeId: z.string().min(1).max(64), points: z.number().int().min(1).max(1000) }))
    .mutation(async ({ ctx, input }) => {
      const result = await store.allocateImpact(ctx.user.id, input.causeId, input.points);
      try {
        const { awardEarnSource } = await import("./token-ledger");
        await awardEarnSource(ctx.user.id, "charity", `${input.causeId}:${input.points}`);
      } catch {
        // Charity allocation stays available if reward tables lag.
      }
      return result;
    }),

  games: publicProcedure.query(() => IMPACT_GAMES),
  submitScore: publicProcedure
    .input(z.object({
      gameId: z.string().min(1).max(64),
      score: z.number().int().min(0).max(100000),
      causeId: z.string().min(1).max(64),
      displayName: z.string().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.recordGameScore({
      userId: ctx.user?.id ?? null,
      displayName: input.displayName || ctx.user?.name || undefined,
      gameId: input.gameId,
      score: input.score,
      causeId: input.causeId,
    })),
  leaderboard: publicProcedure
    .input(z.object({ gameId: z.string().max(64).optional() }).optional())
    .query(async ({ input }) => store.getGameLeaderboard(input?.gameId)),
  gamingHub: publicProcedure.query(async ({ ctx }) => store.getGamingHubState(ctx.user?.id ?? null)),
  commitWagerSeed: protectedProcedure.mutation(async ({ ctx }) => store.commitWagerSeed(ctx.user.id)),
  wagerHistory: protectedProcedure.query(async ({ ctx }) => store.listWagerHistory(ctx.user.id)),
  verifyFairRound: publicProcedure
    .input(z.object({
      serverSeed: z.string().min(8).max(128),
      serverSeedHash: z.string().min(8).max(128),
      clientSeed: z.string().min(1).max(64),
      nonce: z.number().int().min(1).max(1_000_000),
    }))
    .query(({ input }) => store.verifyFairRound(input)),
  wager: protectedProcedure
    .input(z.object({
      game: z.enum(["dice", "wheel", "coinflip", "raffle", "highlow"]),
      wager: z.number().int().min(1).max(500),
      causeId: z.string().min(1).max(64),
      charityBoostBps: z.number().int().min(0).max(1000).default(0),
      clientSeed: z.string().max(64).optional(),
      pick: z.string().max(24).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.playCharityWager({ userId: ctx.user.id, ...input })),

  languageMeta: publicProcedure.query(() => ({ pairs: LANGUAGE_PAIRS, rooms: LANGUAGE_ROOMS, prompts: LANGUAGE_PROMPTS })),
  languageMessages: publicProcedure
    .input(z.object({ roomId: z.string().min(1).max(64) }))
    .query(async ({ input }) => store.listPracticeMessages(input.roomId)),
  languageSend: publicProcedure
    .input(z.object({
      roomId: z.string().min(1).max(64),
      pairId: z.string().min(1).max(16),
      content: z.string().min(1).max(1000),
    }))
    .mutation(async ({ ctx, input }) => store.addPracticeMessage({
      userId: ctx.user?.id ?? null,
      roomId: input.roomId,
      pairId: input.pairId,
      role: "learner",
      content: input.content,
    })),
  languageTutor: publicProcedure
    .input(z.object({ pairId: z.string().min(1).max(16), message: z.string().min(1).max(1000) }))
    .mutation(async ({ input }) => store.tutorLanguage(input.pairId, input.message)),

  validateVideo: publicProcedure
    .input(z.object({
      title: z.string(),
      description: z.string().optional(),
      category: z.string().optional(),
      videoUrl: z.string(),
      thumbnailUrl: z.string().optional(),
    }))
    .mutation(({ input }) => store.previewVideoSubmission(input)),
  submitVideo: protectedProcedure
    .input(z.object({
      title: z.string().min(3).max(120),
      description: z.string().max(2000).optional(),
      category: z.string().max(40).optional(),
      videoUrl: z.string().url(),
      thumbnailUrl: z.string().url().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const valid = store.previewVideoSubmission(input);
      if (!valid.ok) return { success: false as const, message: valid.error };
      const result = await db.createPost({
        authorId: ctx.user.id,
        type: "video",
        content: `${input.title}${input.description ? `\n\n${input.description}` : ""}`,
        mediaUrl: input.videoUrl,
        hashtags: input.category ? [input.category] : undefined,
      });
      if (!result?.id) return { success: false as const, message: "Video could not be saved." };
      await store.awardSky444t(ctx.user.id, "videoUpload", String(result.id));
      return { success: true as const, id: result.id };
    }),
});
