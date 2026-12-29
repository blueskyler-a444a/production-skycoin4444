import { isFinancialMasterOverride } from "@shared/token-features";
/**
 * AI Market Engine Router
 * Public market, ICO, and agent-cycle figures stay unpublished while
 * financial features are off.
 */

import { router, publicProcedure, protectedProcedure, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import { getAllAgents } from "./aiMarketEngine";

const financialOff = () => !isFinancialMasterOverride();

export const aiMarketRouter = router({
  getIcoStats: publicProcedure.query(async () => {
    return null;
  }),

  getAgents: publicProcedure.query(async () => {
    if (financialOff()) return [];
    return getAllAgents();
  }),

  getSignals: publicProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }).optional())
    .query(async () => {
      return [];
    }),

  getActivity: publicProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(30) }).optional())
    .query(async () => {
      return [];
    }),

  getRarityHistory: publicProcedure
    .input(z.object({ days: z.number().min(1).max(30).default(7) }).optional())
    .query(async () => {
      return [];
    }),

  triggerCycle: protectedProcedure
    .input(z.object({ agentId: z.string().optional() }).optional())
    .mutation(async () => {
      return {
        success: false,
        agentName: "",
        signalsGenerated: 0,
        message: "AI market cycles are disabled in this preview.",
      };
    }),

  runAllAgents: adminProcedure.mutation(async () => {
    return { success: false, agentsRun: 0, message: "AI market cycles are disabled in this preview." };
  }),

  getSignalsByAgent: publicProcedure
    .input(z.object({ agentId: z.string(), limit: z.number().default(10) }))
    .query(async () => {
      return [];
    }),

  updateIcoStats: adminProcedure
    .input(z.object({
      totalRaisedUsd: z.number().optional(),
      totalInvestors: z.number().optional(),
      tokenPriceUsd: z.number().optional(),
      currentRound: z.string().optional(),
      roundBonus: z.number().optional(),
    }))
    .mutation(async () => {
      return { success: false, message: "ICO statistics are unpublished in this preview." };
    }),
});
