import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { agentAwayReport, hopeBriefAudit, hopeDailyBrief, livingLaunchDay, validateAgentAction } from "@shared/hope-brief";
import { agentOperations, agentPostingAudit, agentPostingPlan, validateAgentPost } from "@shared/agent-posting";
import { charityMatching, chessCoach, companions, creatorFlywheel, crossAreaCombos, digitalTwinNegotiation, livingUpgradesAudit, livingUpgradesBundle, localQuests } from "@shared/living-upgrades";

const profile = z.object({
  name: z.string().max(80).default("Skyler"),
  city: z.string().max(80).default("Fayetteville"),
  goal: z.string().max(200).default("build good things"),
  interests: z.array(z.string().max(40)).max(12).default([]),
  hour: z.number().int().min(0).max(23).default(9),
  daySeed: z.number().int().min(0).max(366).default(1),
  karma: z.number().min(0).max(1_000_000).default(0),
  streakDays: z.number().int().min(0).max(3650).default(0),
  graceDayAvailable: z.boolean().default(true),
});
const away = z.object({
  hoursAway: z.number().min(0).max(720).default(8),
  dailyCapCredits: z.number().min(0).max(100_000).default(500),
  killSwitchOn: z.boolean().default(false),
});

/** HOPE brief + agent away-report. Simulation only; wire as `hopeBrief` in server/routers.ts. */
export const hopeBriefRouter = router({
  dailyBrief: publicProcedure.input(profile).query(({ input }) => hopeDailyBrief(input)),
  awayReport: publicProcedure.input(away).query(({ input }) => agentAwayReport(input)),
  launchDay: publicProcedure
    .input(z.object({ profile, away }))
    .query(({ input }) => livingLaunchDay(input.profile, input.away)),
  validateAction: publicProcedure
    .input(z.object({
      credits: z.number().min(0).max(1_000_000),
      dailyCapCredits: z.number().min(0).max(100_000),
      critical: z.boolean().default(false),
      humanApproved: z.boolean().default(false),
      killSwitchOn: z.boolean().default(false),
    }))
    .query(({ input }) => ({ errors: validateAgentAction(input), trustLabel: "simulation" as const })),
  postingPlan: publicProcedure
    .input(z.object({ daySeed: z.number().int().min(0).max(366).default(1), killSwitchOn: z.boolean().default(false), pausedAgents: z.array(z.string().max(40)).max(20).default([]) }))
    .query(({ input }) => ({ posts: agentPostingPlan(input), trustLabel: "simulation" as const })),
  operations: publicProcedure
    .input(z.object({ daySeed: z.number().int().min(0).max(366).default(1), killSwitchOn: z.boolean().default(false), pausedAgents: z.array(z.string().max(40)).max(20).default([]) }))
    .query(({ input }) => agentOperations(input)),
  validatePost: publicProcedure
    .input(z.object({ text: z.string().max(1000), postsToday: z.number().int().min(0).max(1000), dailyPostCap: z.number().int().min(0).max(100), critical: z.boolean().default(false), humanApproved: z.boolean().default(false), killSwitchOn: z.boolean().default(false) }))
    .query(({ input }) => ({ errors: validateAgentPost(input), trustLabel: "simulation" as const })),
  livingUpgrades: publicProcedure
    .input(z.object({ daySeed: z.number().int().min(0).max(366).default(1), hour: z.number().int().min(0).max(23).default(20), memoryConsent: z.boolean().default(false), rating: z.number().int().min(100).max(3000).default(1200) }))
    .query(({ input }) => livingUpgradesBundle(input)),
  companions: publicProcedure.input(z.object({ memoryConsent: z.boolean().default(false) })).query(({ input }) => companions(input)),
  digitalTwin: publicProcedure
    .input(z.object({ topic: z.string().max(120).default("creator collab terms"), humanApproved: z.boolean().default(false), held: z.boolean().default(false) }))
    .query(({ input }) => digitalTwinNegotiation(input)),
  combos: publicProcedure.input(z.object({ daySeed: z.number().int().min(0).max(366).default(1) })).query(({ input }) => crossAreaCombos(input.daySeed)),
  localQuests: publicProcedure.input(z.object({ daySeed: z.number().int().min(0).max(366).default(1) })).query(({ input }) => localQuests(input.daySeed)),
  charityMatching: publicProcedure
    .input(z.object({ giveCredits: z.number().int().min(0).max(100000).default(50), matchCapCredits: z.number().int().min(0).max(100000).default(100), poolRemaining: z.number().int().min(0).max(1000000).default(1000) }))
    .query(({ input }) => charityMatching(input)),
  creatorFlywheel: publicProcedure.query(() => creatorFlywheel({})),
  chessCoach: publicProcedure
    .input(z.object({ rating: z.number().int().min(100).max(3000).default(1200), daySeed: z.number().int().min(0).max(366).default(1) }))
    .query(({ input }) => chessCoach(input)),
  audit: publicProcedure.query(() => ({ errors: [...hopeBriefAudit(), ...agentPostingAudit(), ...livingUpgradesAudit()], trustLabel: "simulation" as const })),
});
