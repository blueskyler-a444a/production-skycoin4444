import { z } from "zod";
import { BOUNTY_CATEGORIES } from "@shared/sprint82";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as store from "./sprint82-store";

const categorySchema = z.enum([
  "code-help",
  "design-logos",
  "tutoring",
  "shoutouts-promo",
  "creative",
  "community-good",
]);

export const squadsRouter = router({
  list: publicProcedure.query(async () => store.listSquads()),
  leaderboard: publicProcedure.query(async () => store.getSquadLeaderboard()),
  me: protectedProcedure.query(async ({ ctx }) => store.getMySquad(ctx.user.id)),
  create: protectedProcedure
    .input(z.object({
      name: z.string().min(3).max(48),
      tag: z.string().min(4).max(4),
      motto: z.string().max(160).default("Charity turf, weekly."),
      colorAccent: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#00ff9d"),
    }))
    .mutation(async ({ ctx, input }) => store.createSquad({ userId: ctx.user.id, ...input })),
  join: protectedProcedure
    .input(z.object({
      inviteCode: z.string().min(4).max(16).optional(),
      squadId: z.number().int().positive().optional(),
    }))
    .mutation(async ({ ctx, input }) => store.joinSquad({ userId: ctx.user.id, ...input })),
  leave: protectedProcedure.mutation(async ({ ctx }) => store.leaveSquad(ctx.user.id)),
});

export const chestsRouter = router({
  mine: protectedProcedure.query(async ({ ctx }) => store.listMyChests(ctx.user.id)),
  get: publicProcedure
    .input(z.object({ code: z.string().min(4).max(16) }))
    .query(async ({ input }) => store.getMysteryChest(input.code)),
  create: protectedProcedure
    .input(z.object({ deviceId: z.string().min(8).max(80) }))
    .mutation(async ({ ctx, input }) => store.createMysteryChest({
      userId: ctx.user.id,
      ...store.requestAbuseContext(ctx.req, input.deviceId),
    })),
  claim: protectedProcedure
    .input(z.object({ code: z.string().min(4).max(16), deviceId: z.string().min(8).max(80) }))
    .mutation(async ({ ctx, input }) => store.claimMysteryChest({
      userId: ctx.user.id,
      code: input.code,
      ...store.requestAbuseContext(ctx.req, input.deviceId),
    })),
});

export const bountiesRouter = router({
  categories: publicProcedure.query(() => BOUNTY_CATEGORIES),
  list: publicProcedure
    .input(z.object({ category: categorySchema.optional() }).optional())
    .query(async ({ input }) => store.listBounties(input?.category)),
  create: protectedProcedure
    .input(z.object({
      title: z.string().min(4).max(80),
      description: z.string().min(8).max(800),
      category: categorySchema,
      rewardSky444t: z.number().int().min(10).max(5000),
    }))
    .mutation(async ({ ctx, input }) => store.createBounty({ posterId: ctx.user.id, ...input })),
  claim: protectedProcedure
    .input(z.object({ bountyId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => store.claimBounty(ctx.user.id, input.bountyId)),
  submitProof: protectedProcedure
    .input(z.object({ bountyId: z.number().int().positive(), proofText: z.string().min(8).max(1200) }))
    .mutation(async ({ ctx, input }) => store.submitBountyProof(ctx.user.id, input.bountyId, input.proofText)),
  approve: protectedProcedure
    .input(z.object({ bountyId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => store.approveBounty(ctx.user.id, input.bountyId)),
  cancel: protectedProcedure
    .input(z.object({ bountyId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => store.cancelBounty(ctx.user.id, input.bountyId)),
});

export const impactMapRouter = router({
  overview: publicProcedure.query(async () => store.getImpactMap()),
  receipt: publicProcedure
    .input(z.object({ batchId: z.string().min(3).max(48) }))
    .query(async ({ input }) => store.getImpactReceipt(input.batchId)),
  verify: publicProcedure
    .input(z.object({ batchId: z.string().min(3).max(48) }))
    .mutation(async ({ input }) => store.verifyImpactReceipt(input.batchId)),
});
