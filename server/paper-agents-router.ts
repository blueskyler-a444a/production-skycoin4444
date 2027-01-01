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
import {
  SUPER_APP_AREAS,
  economyHealth,
  hopeNextActions,
  overviewHome,
  personalizedShelves,
  progression,
  strategyLeague,
  utilityDropChoices,
} from "@shared/super-app";
import {
  INVESTOR_DISCLAIMER,
  creatorStudio,
  developerApp,
  eventBooking,
  familyControls,
  gigMatch,
  hopeChatAssist,
  milestoneTracker,
  projectValueMonitor,
  rarityMonitor,
  roomDirectory,
  supportRouting,
  tournament,
} from "@shared/expansion-areas";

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
  /** The 17 super-app areas (shared/super-app.ts). Simulated only. */
  superApp: router({
    areas: publicProcedure.query(() => SUPER_APP_AREAS),
    overview: publicProcedure
      .input(z.object({
        name: z.string().max(40).default("friend"),
        streak: z.number().int().min(0).default(0),
        questsDone: z.number().int().min(0).default(0),
        questsTotal: z.number().int().min(0).max(20).default(3),
        karma: z.number().int().min(0).default(0),
        balanceCredits: z.number().min(0).default(0),
        coopPct: z.number().min(0).max(100).default(0),
      }).optional())
      .query(({ input }) => overviewHome({
        name: input?.name ?? "friend",
        streak: input?.streak ?? 0,
        graceDays: 1,
        questsDone: input?.questsDone ?? 0,
        questsTotal: input?.questsTotal ?? 3,
        karma: input?.karma ?? 0,
        balanceCredits: input?.balanceCredits ?? 0,
        coopPct: input?.coopPct ?? 0,
        agentEvents: AGENT_PERSONAS.slice(0, 3).map((p, i) => ({
          agent: p.displayName,
          text: "standing by to help (simulated activity)",
          at: Date.now() - i * 60000,
        })),
      })),
    shelves: publicProcedure
      .input(z.object({
        interests: z.array(z.string().max(40)).max(20).default([]),
        questKindsDone: z.array(z.string().max(40)).max(10).default([]),
      }).optional())
      .query(({ input }) => personalizedShelves({
        interests: input?.interests ?? [],
        questKindsDone: input?.questKindsDone ?? [],
      })),
    hopeActions: publicProcedure
      .input(z.object({
        questsLeft: z.number().int().min(0).default(0),
        approvalsWaiting: z.number().int().min(0).default(0),
        lessonReady: z.boolean().default(false),
        coopPct: z.number().min(0).max(100).default(0),
        streakAtRisk: z.boolean().default(false),
      }).optional())
      .query(({ input }) => hopeNextActions({
        questsLeft: input?.questsLeft ?? 0,
        approvalsWaiting: input?.approvalsWaiting ?? 0,
        lessonReady: input?.lessonReady ?? false,
        coopPct: input?.coopPct ?? 0,
        streakAtRisk: input?.streakAtRisk ?? false,
      })),
    economyHealth: publicProcedure.query(() => {
      const d = simulateEconomyDay().dashboard() as unknown as Record<string, number>;
      return economyHealth({
        issued: d.issued ?? 0,
        circulating: d.balancesTotal ?? 0,
        treasury: d.treasury ?? 0,
        charity: d.charityPool ?? 0,
        burned: d.burned ?? 0,
        activeUsers: d.activeUsers ?? 0,
        coopPct: 0,
      });
    }),
    league: publicProcedure
      .input(z.array(z.object({
        userId: z.string().max(64),
        strategy: z.string().max(64),
        returnPct: z.number(),
        maxDrawdownPct: z.number(),
        trades: z.number().int().min(0),
      })).max(200))
      .query(({ input }) => strategyLeague(input)),
    progression: publicProcedure
      .input(z.object({ karma: z.number().int().min(0).default(0), dropKind: z.string().max(40).default("general") }).optional())
      .query(({ input }) => ({
        progression: progression(input?.karma ?? 0),
        utilityDrops: utilityDropChoices(input?.dropKind ?? "general"),
      })),
  }),
  /** Expansion areas: messaging, social+, investors monitor, missing areas. */
  expansion: router({
    investorDisclaimer: publicProcedure.query(() => ({ disclaimer: INVESTOR_DISCLAIMER })),
    rooms: publicProcedure.query(() => roomDirectory(SUPER_APP_AREAS.map((a) => a.id))),
    hopeAssist: publicProcedure
      .input(z.object({ kind: z.enum(["summarize", "translate", "draft"]), text: z.string().min(1).max(4000), targetLanguage: z.string().max(10).optional() }))
      .query(({ input }) => hopeChatAssist(input.kind, input.text, input.targetLanguage)),
    // Metrics are caller-supplied operational facts; the monitor adds no
    // valuation, price, or return fields — by construction.
    valueMonitor: publicProcedure
      .input(z.object({
        activeUsers: z.number().int().min(0), utilityCirculationCredits: z.number().min(0),
        testnetVolume: z.number().min(0), coursesCompleted: z.number().int().min(0),
        charityCreditsModeled: z.number().min(0), agentTasksCompleted: z.number().int().min(0),
        treasuryCredits: z.number().min(0), supplyMinted: z.number().min(0),
        supplyCirculating: z.number().min(0), supplyBurned: z.number().min(0),
        asOf: z.string().max(40),
      }))
      .query(({ input }) => projectValueMonitor(input)),
    rarity: publicProcedure
      .input(z.array(z.object({
        id: z.string().max(64), name: z.string().max(120),
        totalSupply: z.number().int().min(0), claimed: z.number().int().min(0),
        traits: z.record(z.string(), z.string()), owners: z.record(z.string(), z.number().int().min(0)),
      })).max(200))
      .query(({ input }) => rarityMonitor(input)),
    milestones: publicProcedure
      .input(z.array(z.object({
        id: z.string().max(64), title: z.string().max(200),
        status: z.enum(["shipped", "in-progress", "planned"]), evidence: z.string().max(500).optional(),
      })).max(200))
      .query(({ input }) => milestoneTracker(input)),
    creatorStudio: publicProcedure
      .input(z.object({ posts: z.number().int().min(0), streams: z.number().int().min(0), salesCredits: z.number().min(0), students: z.number().int().min(0), scheduled: z.number().int().min(0) }))
      .query(({ input }) => creatorStudio(input)),
    eventBooking: publicProcedure
      .input(z.object({
        event: z.object({ id: z.string().max(64), title: z.string().max(200), city: z.string().max(80), kind: z.enum(["meetup", "chess", "networking", "charity"]), capacity: z.number().int().min(1), ticketCredits: z.number().min(0), karmaReward: z.number().min(0) }),
        booked: z.number().int().min(0), personhoodVerified: z.boolean(), balanceCredits: z.number().min(0),
      }))
      .query(({ input }) => eventBooking(input.event, input)),
    gigMatch: publicProcedure
      .input(z.object({
        gig: z.object({ id: z.string().max(64), title: z.string().max(200), budgetCredits: z.number().min(0), requiredSkills: z.array(z.string().max(60)).max(20), humanOrAgent: z.enum(["human", "agent", "either"]) }),
        skills: z.array(z.string().max(60)).max(50), reputation01: z.number().min(0).max(1), isAgent: z.boolean(),
      }))
      .query(({ input }) => gigMatch(input.gig, input)),
    familyControls: protectedProcedure
      .input(z.object({ kidIds: z.array(z.string().max(64)).max(10), allowanceCapCredits: z.number().min(0).max(200).default(50) }))
      .query(({ ctx, input }) => familyControls(String(ctx.user?.id ?? "parent"), input.kidIds, input.allowanceCapCredits)),
    tournament: publicProcedure
      .input(z.object({ game: z.enum(["chess", "strategy", "prediction"]), entrants: z.number().int().min(2).max(10000), rounds: z.number().int().min(1).max(20) }))
      .query(({ input }) => tournament(input)),
    developerApp: publicProcedure
      .input(z.object({ appId: z.string().max(64), scopes: z.array(z.string().max(60)).max(20), revenueSharePct: z.number().min(0).max(90).optional() }))
      .query(({ input }) => developerApp(input)),
    supportRouting: publicProcedure
      .input(z.object({
        ticket: z.object({ id: z.string().max(64), topic: z.string().max(200), openedAt: z.number(), status: z.enum(["hope", "human", "resolved"]), severity: z.enum(["low", "high"]) }),
        hopeConfidence01: z.number().min(0).max(1), userAskedForHuman: z.boolean(),
      }))
      .query(({ input }) => supportRouting(input.ticket, input)),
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
