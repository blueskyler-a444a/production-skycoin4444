import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getTokenFeatureSnapshot, TOKEN_STAKING_POOLS, TOKEN_SWAP_PAIRS, SKY444T_NO_CASH_VALUE_LABEL } from "@shared/token-features";
import { EXTERNAL_MARKET_ASSETS } from "@shared/token-features";
import * as ledger from "./token-ledger";
import { grantSandboxStarter } from "./ecosystem-pillars-store";

export const tokenFeaturesRouter = router({
  status: publicProcedure.query(() => ({
    ...getTokenFeatureSnapshot(),
    stakingPools: TOKEN_STAKING_POOLS,
    swapPairs: TOKEN_SWAP_PAIRS,
    externalMarketAssets: EXTERNAL_MARKET_ASSETS,
    label: SKY444T_NO_CASH_VALUE_LABEL,
  })),
  wallet: publicProcedure.query(async ({ ctx }) => ledger.getWalletSnapshot(ctx.user?.id ?? null)),
  grantStarter: protectedProcedure.mutation(async ({ ctx }) => grantSandboxStarter(ctx.user.id)),
  transfer: protectedProcedure
    .input(z.object({
      to: z.string().min(1).max(80),
      amount: z.number().int().min(1).max(100_000),
      idempotencyKey: z.string().min(8).max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => ledger.transferSky444t({
      fromUserId: ctx.user.id,
      to: input.to,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    })),
  tip: protectedProcedure
    .input(z.object({
      recipientId: z.number().int().positive(),
      amount: z.number().int().min(1).max(10_000),
      idempotencyKey: z.string().min(8).max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => ledger.tipSky444t({
      fromUserId: ctx.user.id,
      recipientId: input.recipientId,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    })),
  stake: protectedProcedure
    .input(z.object({
      poolId: z.string().min(1).max(32),
      amount: z.number().int().min(1).max(100_000),
      idempotencyKey: z.string().min(8).max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => ledger.stakeSky444t({
      userId: ctx.user.id,
      poolId: input.poolId,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    })),
  stakes: protectedProcedure.query(async ({ ctx }) => ledger.listStakePositions(ctx.user.id)),
  claimStake: protectedProcedure
    .input(z.object({ positionId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => ledger.claimStakeRewards(ctx.user.id, input.positionId)),
  unstake: protectedProcedure
    .input(z.object({ positionId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => ledger.unstakeSky444t(ctx.user.id, input.positionId)),
  swap: protectedProcedure
    .input(z.object({
      from: z.string().min(1).max(16),
      to: z.string().min(1).max(16),
      amount: z.number().int().min(1).max(100_000),
      idempotencyKey: z.string().min(8).max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => ledger.swapSky444t({
      userId: ctx.user.id,
      from: input.from,
      to: input.to,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    })),
  attestWagerAge: protectedProcedure
    .input(z.object({ attestedAdult: z.boolean() }))
    .mutation(async ({ ctx, input }) => ledger.attestWagerAge(ctx.user.id, input.attestedAdult)),
  wagerAttestation: protectedProcedure.query(async ({ ctx }) => ({
    attested: await ledger.hasWagerAttestation(ctx.user.id),
  })),
  freeze: adminProcedure
    .input(z.object({
      userId: z.number().int().positive(),
      frozen: z.boolean(),
      reason: z.string().min(3).max(240),
    }))
    .mutation(async ({ ctx, input }) => ledger.freezeAccount(ctx.user.id, input.userId, input.frozen, input.reason)),
  reverse: adminProcedure
    .input(z.object({
      userId: z.number().int().positive(),
      amount: z.number().int().refine((value) => value !== 0, "Amount must be non-zero."),
      reason: z.string().min(3).max(240),
    }))
    .mutation(async ({ ctx, input }) => ledger.reverseLedgerEntry(ctx.user.id, input.userId, input.amount, input.reason)),
  audit: adminProcedure
    .input(z.object({ limit: z.number().int().min(1).max(200).default(50) }).optional())
    .query(async ({ input }) => ledger.listAuditLog(input?.limit ?? 50)),
});
