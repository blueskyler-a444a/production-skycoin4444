import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { CHARITY_WHEEL_SLICES } from "@shared/charity-full-circle";
import * as store from "./charity-full-circle-store";

export const charityFullCircleRouter = router({
  meter: publicProcedure.query(() => store.getCommunityMeter()),
  impact: publicProcedure.query(() => store.getPublicImpactPage()),
  profile: publicProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .query(({ input }) => store.getImpactProfile(input.userId)),
  me: protectedProcedure.query(({ ctx }) => store.getImpactProfile(ctx.user.id)),
  quests: publicProcedure.query(({ ctx }) => store.getQuestState(ctx.user?.id ?? null)),
  completeQuest: protectedProcedure
    .input(z.object({ questId: z.string().min(1).max(32) }))
    .mutation(({ ctx, input }) => store.completeQuest(ctx.user.id, input.questId)),
  voteBoard: publicProcedure.query(() => store.getMonthVoteBoard()),
  castVote: protectedProcedure
    .input(z.object({ causeId: z.string().min(1).max(64) }))
    .mutation(({ ctx, input }) => store.castMonthVote(ctx.user.id, input.causeId)),
  wheel: publicProcedure.query(() => ({ slices: CHARITY_WHEEL_SLICES, demo: true, purchaseRequired: false })),
  spinWheel: protectedProcedure.mutation(({ ctx }) => store.spinCharityWheel(ctx.user.id)),
  useFreeze: protectedProcedure.mutation(({ ctx }) => store.useStreakFreeze(ctx.user.id)),
  donateWin: protectedProcedure
    .input(z.object({ winRef: z.string().min(1).max(80) }))
    .mutation(({ ctx, input }) => store.donateWin(ctx.user.id, input.winRef)),
  joinRaid: protectedProcedure
    .input(z.object({ teamId: z.string().min(1).max(64) }))
    .mutation(({ ctx, input }) => store.joinCharityRaid(ctx.user.id, input.teamId)),
  raid: publicProcedure.query(() => store.getRaidBoard()),
  leaderboard: publicProcedure.query(() => store.getWeeklyLeaderboard()),
  matchHour: publicProcedure.query(() => store.getMatchHourState()),
  adminSetMatchHour: adminProcedure
    .input(z.object({ enabled: z.boolean(), durationMinutes: z.number().int().min(5).max(240).default(60) }))
    .mutation(({ ctx, input }) => store.setMatchHour(ctx.user.id, input.enabled, input.durationMinutes)),
  adminAddReceipt: adminProcedure
    .input(z.object({
      title: z.string().trim().min(2).max(200),
      destination: z.string().trim().min(2).max(200),
      amountNote: z.string().trim().min(1).max(120),
      photoUrl: z.string().url().max(1000).refine((value) => value.startsWith("https://"), "Photo URL must use HTTPS"),
      notes: z.string().trim().max(2000).optional(),
    }))
    .mutation(({ ctx, input }) => store.addCompanyReceipt({ adminId: ctx.user.id, ...input })),
});
