import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  backtestPaperStrategy,
  createPaperPortfolio,
  DEFAULT_PAPER_RISK,
  executePaperOrder,
  mockAdvisor,
  momentumSignal,
  paperSummary,
  simulatedCandles,
  smaCrossoverSignal,
  applyAdvisor,
  type PaperPortfolio,
} from "@shared/paper-trading";
import { createEcosystemAgents } from "@shared/agent-runtime";
import { AGENT_PERSONAS, simulateEconomyDay } from "@shared/living-ecosystem";
import { dailyQuests, hopeDailyBrief } from "@shared/engagement-plus";
import { searchCatalog, UnifiedShop } from "@shared/unified-shop";
import { EcosystemHubs } from "@shared/hubs";
import { EcosystemEconomy } from "@shared/living-ecosystem";

/**
 * Paper-trading automation + ecosystem agent layer.
 * Simulated money only; state is process-local (resets on restart), like
 * other modules in this repo. Consequential agent actions require an
 * authenticated human approval via `agents.decide`.
 */

let portfolio: PaperPortfolio = createPaperPortfolio();
const agents = createEcosystemAgents();
const shopEconomy = new EcosystemEconomy();
const shop = new UnifiedShop(shopEconomy);
const hubs = new EcosystemHubs();
const demoPrices: Record<string, number> = { BTC: 97_000, ETH: 3_400, SOL: 210, SKY444T: 0.44 };

const symbolSchema = z.string().min(2).max(12).regex(/^[A-Za-z0-9]+$/);

export const paperAgentsRouter = router({
  paperTrading: router({
    status: publicProcedure.query(() => ({
      ...paperSummary(portfolio, demoPrices),
      prices: demoPrices,
      risk: DEFAULT_PAPER_RISK,
      audit: portfolio.audit.slice(-50),
    })),
    reset: protectedProcedure.mutation(() => {
      portfolio = createPaperPortfolio();
      return paperSummary(portfolio, demoPrices);
    }),
    /** Run one automation step: strategy signal -> advisor -> risk gate. */
    step: protectedProcedure
      .input(z.object({
        symbol: symbolSchema,
        strategy: z.enum(["sma-crossover", "momentum"]).default("sma-crossover"),
        closes: z.array(z.number().positive()).min(2).max(500),
      }))
      .mutation(async ({ input }) => {
        const symbol = input.symbol.toUpperCase();
        const price = input.closes[input.closes.length - 1]!;
        demoPrices[symbol] = price;
        let signal = input.strategy === "momentum"
          ? momentumSignal(symbol, input.closes)
          : smaCrossoverSignal(symbol, input.closes);
        let sizeMultiplier = 1;
        if (signal.action !== "hold") {
          const verdict = await mockAdvisor.advise(signal, { closes: input.closes });
          ({ signal, sizeMultiplier } = applyAdvisor(signal, verdict));
        }
        const entry = signal.action === "hold"
          ? null
          : executePaperOrder(portfolio, {
              symbol, action: signal.action, strategy: signal.strategy, rationale: signal.rationale,
              targetPctOfEquity: portfolio.config.maxPositionPct * Math.max(0.1, signal.strength) * sizeMultiplier,
            }, demoPrices);
        return { signal, entry, summary: paperSummary(portfolio, demoPrices) };
      }),
    backtest: publicProcedure
      .input(z.object({
        symbol: symbolSchema.default("BTC"),
        strategy: z.enum(["sma-crossover", "momentum"]).default("sma-crossover"),
        seed: z.number().int().default(4444),
        bars: z.number().int().min(30).max(1000).default(160),
      }).optional())
      .query(async ({ input }) => {
        const symbol = (input?.symbol ?? "BTC").toUpperCase();
        return backtestPaperStrategy({
          symbol,
          candles: simulatedCandles(input?.seed ?? 4444, input?.bars ?? 160),
          strategy: input?.strategy ?? "sma-crossover",
          advisor: mockAdvisor,
        });
      }),
  }),
  hubs: router({
    architecture: publicProcedure.query(() => hubs.architecture()),
    agentsConsole: publicProcedure.query(() => hubs.agents.console()),
  }),
  shop: router({
    catalog: publicProcedure
      .input(z.object({
        query: z.string().max(100).default(""),
        category: z.enum(["marketplace", "course", "agent-service", "hope-plan", "charity-bundle", "collectible"]).optional(),
      }).optional())
      .query(({ input }) => searchCatalog(input?.query ?? "", input?.category)),
    checkout: protectedProcedure
      .input(z.object({ cart: z.array(z.object({ sku: z.string().max(40), qty: z.number().int().min(1).max(100) })).min(1).max(50) }))
      .mutation(({ ctx, input }) => {
        const buyer = String(ctx.user?.id ?? "member");
        if (shopEconomy.balance(buyer) === 0) shopEconomy.reward(buyer, 1000, "starter credits (simulated)");
        try {
          return shop.checkout(buyer, input.cart);
        } catch (error) {
          throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Checkout failed" });
        }
      }),
  }),
  engagement: router({
    dailyQuests: publicProcedure
      .input(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).optional())
      .query(({ input }) => dailyQuests(input?.date ?? new Date().toISOString().slice(0, 10))),
    dailyBrief: publicProcedure
      .input(z.object({ name: z.string().max(40).default("friend"), streak: z.number().int().min(0).default(0) }).optional())
      .query(({ input }) => ({
        brief: hopeDailyBrief({
          name: input?.name ?? "friend",
          quests: dailyQuests(new Date().toISOString().slice(0, 10)),
          streak: input?.streak ?? 0,
          coopPct: 0,
        }),
      })),
  }),
  economy: router({
    dashboard: publicProcedure.query(() => simulateEconomyDay().dashboard()),
    personas: publicProcedure.query(() => AGENT_PERSONAS),
  }),
  agents: router({
    list: publicProcedure.query(() => ({
      agents: agents.listAgents(),
      pendingApprovals: agents.pendingApprovals(),
      audit: agents.audit.slice(-50),
    })),
    runTask: protectedProcedure
      .input(z.object({ agentId: z.string().max(64), task: z.string().min(1).max(500) }))
      .mutation(async ({ input }) => {
        try {
          return await agents.runTask(input.agentId, input.task);
        } catch (error) {
          throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Agent task failed" });
        }
      }),
    decide: protectedProcedure
      .input(z.object({ actionId: z.string().max(64), approve: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        try {
          return await agents.decide(input.actionId, input.approve, String(ctx.user?.id ?? "human"));
        } catch (error) {
          throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Decision failed" });
        }
      }),
    killSwitch: protectedProcedure
      .input(z.object({ agentId: z.string().max(64), killed: z.boolean() }))
      .mutation(({ input }) => {
        agents.setKillSwitch(input.agentId, input.killed);
        return { agents: agents.listAgents() };
      }),
  }),
});
