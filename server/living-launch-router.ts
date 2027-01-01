import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { activationFunnel, agentWorkFeed, firstSixtySeconds, hopeBrief, hopeNextBestAction, karmaCelebration, launchAudit, livingFayettevilleMap, SKYLER_STORY_BEATS } from "@shared/living-launch";

const profile = z.object({
  name: z.string().max(80).default("Skyler"),
  city: z.string().max(80).default("Fayetteville"),
  interests: z.array(z.string().max(40)).max(12).default([]),
  goal: z.string().max(200).default("build good things"),
  reducedMotion: z.boolean().default(false),
  largeText: z.boolean().default(false),
});

/** Living launch experience. Simulation only; wire as `livingLaunch` in server/routers.ts. */
export const livingLaunchRouter = router({
  experience: publicProcedure.input(profile).query(({ input }) => ({
    trustLabel: "simulation" as const,
    beats: firstSixtySeconds(input),
    brief: hopeBrief(input),
    nextBestAction: hopeNextBestAction(input),
    map: livingFayettevilleMap(),
    agentWork: agentWorkFeed(),
    storyBeats: SKYLER_STORY_BEATS,
    celebration: karmaCelebration(10, input.reducedMotion),
  })),
  funnel: publicProcedure
    .input(z.object({ events: z.array(z.object({ step: z.string(), atSecond: z.number().min(0).max(3600) })).max(100) }))
    .query(({ input }) => activationFunnel(input.events)),
  audit: publicProcedure.query(() => ({ errors: launchAudit(), trustLabel: "simulation" as const })),
});
