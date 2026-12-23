import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";

const DISABLED = "Commerce marketplace upgrades are disabled in this preview.";

export const commerceMarketplaceRouter = router({
  mintNFT: protectedProcedure
    .input(z.object({ name: z.string(), metadata: z.record(z.string(), z.any()) }))
    .mutation(async () => ({ success: false, error: DISABLED })),

  createListing: protectedProcedure
    .input(z.object({ itemId: z.string(), price: z.number(), duration: z.number() }))
    .mutation(async () => ({ success: false, error: DISABLED })),

  startAuction: protectedProcedure
    .input(z.object({ itemId: z.string(), startPrice: z.number() }))
    .mutation(async () => ({ success: false, error: DISABLED })),

  releaseEscrow: protectedProcedure
    .input(z.object({ escrowId: z.string() }))
    .mutation(async () => ({ success: false, error: DISABLED })),

  submitReview: protectedProcedure
    .input(z.object({ sellerId: z.string(), rating: z.number(), comment: z.string() }))
    .mutation(async () => ({ success: false, error: DISABLED })),

  getSellerRating: publicProcedure
    .input(z.object({ sellerId: z.string() }))
    .query(async () => ({
      rating: 0,
      reviews: 0,
      trustScore: 0,
      unpublished: true,
    })),

  getTokens: publicProcedure.query(async () => ({
    tokens: [] as Array<{ symbol: string; balance: number }>,
    unpublished: true,
  })),

  getLiquidityPools: publicProcedure.query(async () => ({
    pools: [] as Array<{ id: string; tvl: number; apy: number }>,
    unpublished: true,
  })),

  getPrices: publicProcedure.query(async () => ({
    prices: {} as Record<string, number>,
    unpublished: true,
  })),

  initiateSwap: protectedProcedure
    .input(z.object({ fromToken: z.string(), toToken: z.string(), amount: z.number() }))
    .mutation(async () => ({ success: false, error: DISABLED })),
});
