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
import {
  LAWFUL_FRONTIER_GUARDRAILS, SKY_GAMES, gamesFor, chessTimeControl, puzzleRushScore,
  hopeCoachMove, chessTrainerPlan, clubLeagueStandings, simulEvent, kidChessSchool,
  tradingLeagueScore, communityBossBattle, creatorGamePublish, tournamentBracket,
  charityPoolAllocation, eloUpdate, fairMatchmaking, antiCheatSignals,
  parentalGameControls, calibrationReport, agentReputationV2, treasuryPolicySim,
  personhoodTier, verifiableRarity, provablyFairCommit, provablyFairOutcome,
  verifyProvablyFair,
} from "@shared/sky-gaming-frontier";
import {
  SKYLIVE_STATUS, transportPlan, abrSelect, createStream, streamAccess, tipSplit,
  chatGate, captionPlan, charityTelethon, streamHealth, SKYLIVE_INFRA_PHASES,
  streamCostEstimate,
} from "@shared/sky-live";
import { AREA_DEPTH, areasByWave, depthAudit, permissionCheck } from "@shared/area-depth";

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
  /** SkyGaming expansion + lawful frontier. Zero gambling; simulated credits. */
  skyGaming: router({
    guardrails: publicProcedure.query(() => LAWFUL_FRONTIER_GUARDRAILS),
    catalog: publicProcedure
      .input(z.object({ category: z.enum(["chess", "strategy-mind", "word-knowledge", "coop-social", "creator"]).optional(), kidSafeOnly: z.boolean().default(false) }).optional())
      .query(({ input }) => gamesFor({ category: input?.category, kidSafeOnly: input?.kidSafeOnly ?? false })),
    allGames: publicProcedure.query(() => SKY_GAMES),
    chess: router({
      timeControl: publicProcedure.input(z.enum(["bullet", "blitz", "rapid", "classical"])).query(({ input }) => chessTimeControl(input)),
      puzzleRush: publicProcedure.input(z.object({ solved: z.number().int().min(0), failed: z.number().int().min(0), secondsUsed: z.number().min(0) })).query(({ input }) => puzzleRushScore(input)),
      coachMove: publicProcedure.input(z.object({ centipawnLoss: z.number().min(0), bestMove: z.string().max(10), playedMove: z.string().max(10), phase: z.enum(["opening", "middlegame", "endgame"]) })).query(({ input }) => hopeCoachMove(input)),
      trainer: publicProcedure.input(z.object({ rating: z.number().int().min(0).max(4000), focus: z.enum(["opening", "endgame", "tactics"]) })).query(({ input }) => chessTrainerPlan(input)),
      league: publicProcedure.input(z.array(z.object({ player: z.string().max(64), wins: z.number().int().min(0), draws: z.number().int().min(0), losses: z.number().int().min(0) })).max(500)).query(({ input }) => clubLeagueStandings(input)),
      simul: publicProcedure.input(z.object({ host: z.string().max(64), hostRating: z.number().int().min(0), boards: z.number().int().min(1).max(50), charityPoolCredits: z.number().min(0) })).query(({ input }) => simulEvent(input)),
      kidSchool: publicProcedure.input(z.object({ ageBand: z.enum(["under-13", "13-17", "adult"]), parentApproved: z.boolean(), chatEnabled: z.boolean() })).query(({ input }) => kidChessSchool(input)),
    }),
    tradingLeague: publicProcedure.input(z.object({ returnPct: z.number(), maxDrawdownPct: z.number(), trades: z.number().int().min(0), ruleBreaks: z.number().int().min(0) })).query(({ input }) => tradingLeagueScore(input)),
    bossBattle: publicProcedure.input(z.object({ participants: z.number().int().min(0), damagePerParticipant: z.number().min(0), bossHp: z.number().min(1), charityPoolCredits: z.number().min(0) })).query(({ input }) => communityBossBattle(input)),
    creatorPublish: protectedProcedure.input(z.object({ title: z.string().min(1).max(120), priceCredits: z.number().min(0).max(1000), kidSafe: z.boolean(), remixOf: z.string().max(64).optional() }))
      .mutation(({ ctx, input }) => creatorGamePublish({ creatorId: String(ctx.user?.id ?? "creator"), ...input })),
    bracket: publicProcedure.input(z.array(z.object({ player: z.string().max(64), rating: z.number() })).min(2).max(1024)).query(({ input }) => tournamentBracket(input)),
    charityPool: publicProcedure.input(z.object({ poolCredits: z.number().min(0), winners: z.array(z.object({ player: z.string().max(64), place: z.number().int().min(1), charityId: z.string().max(64) })).max(3) })).query(({ input }) => charityPoolAllocation(input)),
    elo: publicProcedure.input(z.object({ ratingA: z.number(), ratingB: z.number(), scoreA: z.union([z.literal(0), z.literal(0.5), z.literal(1)]) })).query(({ input }) => eloUpdate(input)),
    matchmaking: publicProcedure.input(z.array(z.object({ userId: z.string().max(64), rating: z.number(), personhoodVerified: z.boolean() })).max(1000)).query(({ input }) => fairMatchmaking(input)),
    antiCheat: publicProcedure.input(z.object({ engineMatchPct: z.number().min(0).max(100), moveTimeVarianceMs: z.number().min(0), ratingJump30d: z.number(), duplicateAccounts: z.number().int().min(0) })).query(({ input }) => antiCheatSignals(input)),
    parental: protectedProcedure.input(z.object({ ageBand: z.enum(["under-13", "13-17", "adult"]), dailyMinuteCap: z.number().int().min(0), allowChat: z.boolean(), allowCreatorGames: z.boolean() })).query(({ input }) => parentalGameControls(input)),
  }),
  /** Lawful frontier: information markets, treasury sim, rarity, provably fair earned. */
  frontierWild: router({
    calibration: publicProcedure.input(z.array(z.object({ probYes: z.number().gt(0).lt(1), outcomeYes: z.boolean() })).max(10000)).query(({ input }) => calibrationReport(input)),
    agentReputation: publicProcedure.input(z.object({ completed: z.number().int().min(0), disputed: z.number().int().min(0), refunded: z.number().int().min(0), onTimePct: z.number().min(0).max(100), auditReceipts: z.number().int().min(0) })).query(({ input }) => agentReputationV2(input)),
    treasurySim: publicProcedure.input(z.object({ treasuryCredits: z.number().min(0), inflowCredits: z.number().min(0), reservePct: z.number().min(0).max(100), charityPct: z.number().min(0).max(100), burnPct: z.number().min(0).max(100), agentOpsCapCredits: z.number().min(0), requestedSpendCredits: z.number().min(0) })).query(({ input }) => treasuryPolicySim(input)),
    personhood: publicProcedure.input(z.object({ challengePassed: z.boolean(), vouches: z.number().int().min(0), accountAgeDays: z.number().int().min(0), duplicateSignals: z.number().int().min(0) })).query(({ input }) => personhoodTier(input)),
    rarity: publicProcedure.input(z.object({ collectibleId: z.string().max(64), totalSupply: z.number().int().min(0), claimed: z.number().int().min(0), traitCounts: z.record(z.string(), z.number().int().min(0)) })).query(({ input }) => verifiableRarity(input)),
    provablyFairCommit: publicProcedure.input(z.object({ serverSeed: z.string().min(8).max(200) })).query(({ input }) => provablyFairCommit(input.serverSeed)),
    provablyFairOutcome: publicProcedure.input(z.object({ serverSeed: z.string().min(8).max(200), userId: z.string().max(64), nonce: z.number().int().min(0), odds: z.array(z.object({ prize: z.string().max(80), probability: z.number().gt(0).lt(1) })).min(2).max(20) })).query(({ input }) => provablyFairOutcome(input)),
    provablyFairVerify: publicProcedure.input(z.object({ serverSeed: z.string().min(8).max(200), commitment: z.string().length(64) })).query(({ input }) => ({ verified: verifyProvablyFair(input) })),
  }),
  /** SkyLive deep: domain logic/design; not deployed streaming infra. */
  skyLive: router({
    status: publicProcedure.query(() => SKYLIVE_STATUS),
    infraPhases: publicProcedure.query(() => SKYLIVE_INFRA_PHASES),
    transport: publicProcedure.input(z.object({ viewers: z.number().int().min(0), interactive: z.boolean(), latencyBudgetMs: z.number().min(0) })).query(({ input }) => transportPlan(input)),
    abr: publicProcedure.input(z.object({ downlinkKbps: z.number().min(0), lowPowerMode: z.boolean(), audioOnlyPreferred: z.boolean() })).query(({ input }) => abrSelect(input)),
    createStream: protectedProcedure.input(z.object({
      title: z.string().min(1).max(200), kind: z.enum(["creator", "games-spectating", "live-class", "language-room", "charity-telethon", "event"]),
      visibility: z.enum(["public", "private", "ticketed"]), ticketCredits: z.number().min(0).max(1000),
      scheduledAt: z.number().nullable(), coHosts: z.array(z.string().max(64)).max(4),
      guests: z.array(z.string().max(64)).max(20), shopShelfSkus: z.array(z.string().max(40)).max(20),
    })).mutation(({ ctx, input }) => createStream({ hostId: String(ctx.user?.id ?? "host"), ...input })),
    tipSplit: publicProcedure.input(z.object({ tipCredits: z.number().int().min(1).max(500) })).query(({ input }) => tipSplit(input)),
    chatGate: publicProcedure.input(z.object({ personhoodVerified: z.boolean(), accountAgeDays: z.number().int().min(0), messagesLastMinute: z.number().int().min(0), slowModeSec: z.number().int().min(0), raidMode: z.boolean(), followerOnly: z.boolean(), isFollower: z.boolean() })).query(({ input }) => chatGate(input)),
    captions: publicProcedure.input(z.object({ spokenLanguage: z.string().max(10), viewerLanguage: z.string().max(10), lowPowerMode: z.boolean() })).query(({ input }) => captionPlan(input)),
    telethon: publicProcedure.input(z.object({ goalCredits: z.number().min(0), raisedCredits: z.number().min(0), donors: z.number().int().min(0), matchingPoolCredits: z.number().min(0) })).query(({ input }) => charityTelethon(input)),
    health: publicProcedure.input(z.object({ ingestBitrateKbps: z.number().min(0), droppedFramesPct: z.number().min(0).max(100), viewers: z.number().int().min(0), chatPerMinute: z.number().min(0), bufferEvents: z.number().int().min(0) })).query(({ input }) => streamHealth(input)),
    costEstimate: publicProcedure.input(z.object({ viewers: z.number().int().min(0), hours: z.number().min(0), avgBitrateKbps: z.number().min(0), egressCostPerGb: z.number().min(0), transcodeCostPerHour: z.number().min(0) })).query(({ input }) => streamCostEstimate(input)),
    accessCheck: publicProcedure.input(z.object({
      stream: z.object({ id: z.string(), hostId: z.string(), title: z.string(), kind: z.enum(["creator", "games-spectating", "live-class", "language-room", "charity-telethon", "event"]), visibility: z.enum(["public", "private", "ticketed"]), ticketCredits: z.number(), scheduledAt: z.number().nullable(), status: z.enum(["scheduled", "live", "ended"]), coHosts: z.array(z.string()), guests: z.array(z.string()), shopShelfSkus: z.array(z.string()) }),
      viewer: z.object({ userId: z.string(), personhoodVerified: z.boolean(), ticketPaidCredits: z.number(), invited: z.boolean() }),
    })).query(({ input }) => streamAccess(input.stream, input.viewer)),
  }),
  /** Complete-product depth registry for all 32 areas. */
  areaDepth: router({
    all: publicProcedure.query(() => AREA_DEPTH),
    byWave: publicProcedure.input(z.union([z.literal(1), z.literal(2), z.literal(3)])).query(({ input }) => areasByWave(input)),
    audit: publicProcedure.query(() => depthAudit()),
    permission: publicProcedure.input(z.object({ role: z.enum(["member", "creator", "moderator", "operator", "agent", "kid"]), action: z.string().max(60) })).query(({ input }) => permissionCheck(input)),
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
