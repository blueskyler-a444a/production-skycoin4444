import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  COMMUNITY_CAUSES,
  GOOD_KARMA_DISCLAIMER,
  MISTAKE_JAR_AMOUNTS,
  ROUND_UP_PREFERENCES,
} from "@shared/good-karma";
import * as karma from "./good-karma-store";

export const charityKarmaRouter = router({
  karmaCatalog: publicProcedure.query(() => ({
    amounts: MISTAKE_JAR_AMOUNTS,
    causes: COMMUNITY_CAUSES,
    roundUp: ROUND_UP_PREFERENCES,
    disclaimer: GOOD_KARMA_DISCLAIMER,
  })),
  getKarmaProfile: publicProcedure
    .input(z.object({ userId: z.number().int().positive().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const userId = input?.userId ?? ctx.user?.id;
      if (!userId) {
        return {
          userId: 0,
          karmaScore: 0,
          rank: { id: "turning-it-around", label: "Turning It Around", minKarma: 0 },
          nextRank: { id: "second-chance", label: "Second Chance", minKarma: 40 },
          progress: 0,
          remaining: 40,
          roundUpPreference: "off" as const,
          lifetimeCharitySky444t: 0,
          mistakeJarDrops: 0,
          goodDeedsCompleted: 0,
          cheersGiven: 0,
          impact: { mealsFunded: 0, youthMentorshipHours: 0, cleanWaterDays: 0, animalCareDays: 0, techLessonHours: 0 },
          disclaimer: GOOD_KARMA_DISCLAIMER,
          modeled: true as const,
        };
      }
      return karma.getKarmaProfile(userId);
    }),
  setRoundUpPreference: protectedProcedure
    .input(z.object({ preference: z.enum(ROUND_UP_PREFERENCES) }))
    .mutation(async ({ ctx, input }) => karma.setRoundUpPreference(ctx.user.id, input.preference)),
  previewRoundUp: publicProcedure
    .input(z.object({ amount: z.number().int().min(1).max(100_000) }))
    .query(async ({ ctx, input }) => karma.previewRoundUp(ctx.user?.id ?? null, input.amount)),
  mistakeJar: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(50).default(24) }).optional())
    .query(async ({ input }) => karma.listMistakeJar(input?.limit ?? 24)),
  dropMistakeJar: protectedProcedure
    .input(z.object({
      amount: z.union([z.literal(1), z.literal(5), z.literal(25), z.literal(100)]),
      causeId: z.string().min(2).max(40),
      confession: z.string().max(280).optional(),
      anonymous: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => karma.dropMistakeJar({ userId: ctx.user.id, ...input })),
  cheerMistakeJar: protectedProcedure
    .input(z.object({ dropId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => karma.cheerMistakeJar(ctx.user.id, input.dropId)),
  matchMistakeJar: protectedProcedure
    .input(z.object({ dropId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => karma.matchMistakeJar(ctx.user.id, input.dropId)),
  goodDeeds: publicProcedure.query(async () => karma.listGoodDeeds()),
  postGoodDeed: protectedProcedure
    .input(z.object({ title: z.string().min(4).max(120), summary: z.string().min(8).max(280) }))
    .mutation(async ({ ctx, input }) => karma.postGoodDeed(ctx.user.id, input.title, input.summary)),
  completeGoodDeed: protectedProcedure
    .input(z.object({ bountyId: z.number().int().positive(), note: z.string().max(240).optional() }))
    .mutation(async ({ ctx, input }) => karma.completeGoodDeed(ctx.user.id, input.bountyId, input.note)),
  upvoteGoodDeed: protectedProcedure
    .input(z.object({ bountyId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => karma.upvoteGoodDeed(ctx.user.id, input.bountyId)),
  causeVoteBoard: publicProcedure.query(async ({ ctx }) => karma.getCauseVoteBoard(ctx.user?.id ?? null)),
  castCauseVote: protectedProcedure
    .input(z.object({ causeId: z.string().min(2).max(40) }))
    .mutation(async ({ ctx, input }) => karma.castCauseVote(ctx.user.id, input.causeId)),
});
