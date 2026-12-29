import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COMMUNITY_VOTE_CATEGORIES, COMMUNITY_VOTE_FORMULA_COPY } from "@shared/community-vote";
import { LINKABLE_CHAINS } from "@shared/wallets";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { rateLimiter } from "./scaling-config";
import {
  castVote,
  closePoll,
  createPoll,
  getPoll,
  getVoteHub,
  getVotingPower,
  listPolls,
  listProposals,
  proposePoll,
  reviewProposal,
  updateVoteSettings,
} from "./community-vote-store";
import { completeWalletLink, listLinkedWallets, startWalletLink, unlinkWallet } from "./wallets";

const categorySchema = z.enum(COMMUNITY_VOTE_CATEGORIES);
const chainSchema = z.enum(LINKABLE_CHAINS);

function requirePgpAdmin(user: { role?: string | null; loginMethod?: string | null; openId?: string | null }) {
  if (user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
  }
  const pgp = user.loginMethod === "pgp" || Boolean(user.openId?.startsWith("pgp:"));
  if (!pgp) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Community poll administration is PGP-only." });
  }
}

const pollDraftSchema = z.object({
  title: z.string().min(4).max(180),
  description: z.string().min(8).max(2000),
  category: categorySchema,
  options: z.array(z.string().min(1).max(160)).min(2).max(6),
  startsAt: z.string().min(8),
  endsAt: z.string().min(8),
});

export const walletsRouter = router({
  list: protectedProcedure.query(({ ctx }) => listLinkedWallets(ctx.user.id)),
  startLink: protectedProcedure
    .input(z.object({
      chain: chainSchema,
      address: z.string().min(8).max(128),
      method: z.enum(["signature", "self-transfer"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const limit = rateLimiter.check(`wallet:${ctx.user.id}`, "api:wallet.link");
      if (!limit.allowed) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many wallet-link attempts." });
      try {
        return await startWalletLink({ userId: ctx.user.id, ...input });
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Could not start wallet link." });
      }
    }),
  completeLink: protectedProcedure
    .input(z.object({
      challengeId: z.string().min(4).max(64),
      signature: z.string().max(512).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await completeWalletLink({ userId: ctx.user.id, ...input });
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Could not verify wallet ownership." });
      }
    }),
  unlink: protectedProcedure
    .input(z.object({ chain: chainSchema }))
    .mutation(({ ctx, input }) => unlinkWallet(ctx.user.id, input.chain)),
});

export const communityVoteRouter = router({
  hub: publicProcedure.query(({ ctx }) => getVoteHub(ctx.user)),
  list: publicProcedure
    .input(z.object({
      category: categorySchema.optional(),
      archive: z.boolean().optional(),
    }).optional())
    .query(({ ctx, input }) => listPolls({
      category: input?.category,
      archive: input?.archive,
      viewerId: ctx.user?.id ?? null,
    })),
  poll: publicProcedure
    .input(z.object({ pollId: z.number().int().positive() }))
    .query(({ ctx, input }) => getPoll(input.pollId, ctx.user?.id ?? null)),
  power: publicProcedure
    .input(z.object({ pollId: z.number().int().positive().optional() }).optional())
    .query(({ ctx, input }) => getVotingPower(ctx.user, input?.pollId)),
  formula: publicProcedure.query(() => ({ lines: COMMUNITY_VOTE_FORMULA_COPY })),
  vote: protectedProcedure
    .input(z.object({ pollId: z.number().int().positive(), optionId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      try {
        return await castVote({ user: ctx.user, pollId: input.pollId, optionId: input.optionId });
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Vote failed." });
      }
    }),
  propose: protectedProcedure
    .input(pollDraftSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        return await proposePoll({ user: ctx.user, ...input });
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Proposal failed." });
      }
    }),
  adminCreate: adminProcedure
    .input(pollDraftSchema)
    .mutation(async ({ ctx, input }) => {
      requirePgpAdmin(ctx.user);
      try {
        return await createPoll({ actor: ctx.user, ...input });
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Could not create poll." });
      }
    }),
  adminClose: adminProcedure
    .input(z.object({ pollId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      requirePgpAdmin(ctx.user);
      return closePoll(input.pollId);
    }),
  adminProposals: adminProcedure.query(({ ctx }) => {
    requirePgpAdmin(ctx.user);
    return listProposals("pending");
  }),
  adminReview: adminProcedure
    .input(z.object({
      proposalId: z.number().int().positive(),
      approve: z.boolean(),
      note: z.string().max(400).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      requirePgpAdmin(ctx.user);
      try {
        return await reviewProposal({ actor: ctx.user, ...input });
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Review failed." });
      }
    }),
  adminSettings: adminProcedure.query(async ({ ctx }) => {
    requirePgpAdmin(ctx.user);
    const hub = await getVoteHub(ctx.user);
    return hub.settings;
  }),
  adminUpdateSettings: adminProcedure
    .input(z.object({
      capShare: z.number().min(0.01).max(1).optional(),
      proposalReputation: z.number().int().min(0).max(1_000_000).optional(),
      table: z.object({
        SKY444T: z.number().min(0).max(1_000_000).optional(),
        DOGE: z.number().min(0).max(1_000_000).optional(),
        TRUMP: z.number().min(0).max(1_000_000).optional(),
      }).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      requirePgpAdmin(ctx.user);
      try {
        return await updateVoteSettings(input);
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Could not update settings." });
      }
    }),
});
