import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";

/**
 * Commerce endpoints are deliberately fail-closed until persistent storage,
 * verified supplier data, payment-provider webhooks, and audited settlement
 * flows are connected. Never return success-shaped placeholder transactions.
 */
const unavailable = (feature: string) => ({
  status: "unavailable" as const,
  feature,
  message: "This feature is not connected to a verified production service.",
});

export const commerceMarketplaceRouter = router({
  mintNFT: protectedProcedure
    .input(z.object({ name: z.string(), metadata: z.record(z.string(), z.any()) }))
    .mutation(() => unavailable("NFT minting")),

  createListing: protectedProcedure
    .input(z.object({ itemId: z.string(), price: z.number().positive(), duration: z.number().positive() }))
    .mutation(() => unavailable("Marketplace listing creation")),

  startAuction: protectedProcedure
    .input(z.object({ itemId: z.string(), startPrice: z.number().positive() }))
    .mutation(() => unavailable("Auctions")),

  releaseEscrow: protectedProcedure
    .input(z.object({ escrowId: z.string().min(1) }))
    .mutation(() => unavailable("Escrow release")),

  submitReview: protectedProcedure
    .input(z.object({ sellerId: z.string().min(1), rating: z.number().int().min(1).max(5), comment: z.string().min(1) }))
    .mutation(() => unavailable("Verified-purchase reviews")),

  getSellerRating: publicProcedure
    .input(z.object({ sellerId: z.string().min(1) }))
    .query(() => unavailable("Seller ratings")),

  getTokens: publicProcedure.query(() => unavailable("Wallet balances")),

  getLiquidityPools: publicProcedure.query(() => unavailable("Liquidity pool data")),

  getPrices: publicProcedure.query(() => unavailable("Live asset prices")),

  initiateSwap: protectedProcedure
    .input(z.object({ fromToken: z.string().min(1), toToken: z.string().min(1), amount: z.number().positive() }))
    .mutation(() => unavailable("Token swaps")),
});
