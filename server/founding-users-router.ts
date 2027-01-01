import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import {
  appealWindow, assignWaitlistWaves, auditAccessibility, checkRateLimit,
  FOUNDING_RATE_LIMITS, FOUNDING_SCREEN_CONTRACTS, foundingUsersOverview,
  intakeFeedback, issueInvite, moderationQueue, onboardingFunnel,
  prioritizeIntake, redeemInvite, validateModAction, validateWaitlistEntry,
} from "@shared/founding-users";

/**
 * Founding-user readiness. Simulation/validation only: these procedures
 * compute and validate, they do not store personal data. Real intake
 * persistence waits for staging + counsel-reviewed terms/privacy.
 */
export const foundingUsersRouter = router({
  overview: publicProcedure.query(() => foundingUsersOverview()),
  validateWaitlist: publicProcedure
    .input(z.object({
      handle: z.string().max(60),
      interests: z.array(z.string().max(60)).max(12).default([]),
      joinedDay: z.number().int().min(0).max(3650).default(0),
      consentToContact: z.boolean().default(false),
    }))
    .query(({ input }) => ({ errors: validateWaitlistEntry(input), stored: false as const, trustLabel: "simulation" as const })),
  waves: publicProcedure
    .input(z.object({
      day: z.number().int().min(0).max(3650).default(0),
      entries: z.array(z.object({
        handle: z.string().max(30), interests: z.array(z.string().max(40)).max(8).default([]),
        joinedDay: z.number().int().min(0).max(3650), consentToContact: z.boolean().default(false),
      })).max(2000).default([]),
    }))
    .query(({ input }) => assignWaitlistWaves(input.entries, input.day)),
  invite: publicProcedure
    .input(z.object({ handle: z.string().max(30), wave: z.number().int().min(1).max(3).default(1), issuedDay: z.number().int().min(0).max(3650).default(0), redeemDay: z.number().int().min(0).max(3650).default(0) }))
    .query(({ input }) => {
      const invite = issueInvite(input.handle, input.wave, input.issuedDay);
      return { invite, redemption: redeemInvite(invite, input.handle, input.redeemDay), trustLabel: "simulation" as const };
    }),
  funnel: publicProcedure
    .input(z.object({
      landed: z.number().int().min(0).max(10_000_000).default(0),
      waitlisted: z.number().int().min(0).max(10_000_000).default(0),
      invited: z.number().int().min(0).max(10_000_000).default(0),
      account_created: z.number().int().min(0).max(10_000_000).default(0),
      hope_intro: z.number().int().min(0).max(10_000_000).default(0),
      first_quest: z.number().int().min(0).max(10_000_000).default(0),
      first_post_or_lesson: z.number().int().min(0).max(10_000_000).default(0),
      day7_return: z.number().int().min(0).max(10_000_000).default(0),
    }))
    .query(({ input }) => onboardingFunnel(input)),
  intake: publicProcedure
    .input(z.object({
      category: z.enum(["bug", "idea", "account_help", "safety", "accessibility", "other"]).default("other"),
      severity: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(2),
      text: z.string().max(2000),
      submittedDay: z.number().int().min(0).max(3650).default(0),
    }))
    .query(({ input }) => ({ item: prioritizeIntake([intakeFeedback(input)])[0], stored: false as const, trustLabel: "simulation" as const })),
  moderation: publicProcedure
    .input(z.object({
      reports: z.array(z.object({
        id: z.string().max(60),
        reason: z.enum(["spam", "harassment", "scam", "impersonation", "child_safety", "other"]),
        reportedDay: z.number().int().min(0).max(3650),
        priorStrikes: z.number().int().min(0).max(20).default(0),
      })).max(500).default([]),
    }))
    .query(({ input }) => ({ queue: moderationQueue(input.reports), trustLabel: "simulation" as const })),
  validateAction: publicProcedure
    .input(z.object({
      action: z.enum(["none", "hide_content", "warn", "limit_posting", "suspend", "ban"]),
      decidedBy: z.enum(["agent", "human"]),
      humanApproved: z.boolean().default(false),
    }))
    .query(({ input }) => ({ errors: validateModAction(input), trustLabel: "simulation" as const })),
  appeal: publicProcedure
    .input(z.object({ actionDay: z.number().int().min(0).max(3650), appealDay: z.number().int().min(0).max(3650) }))
    .query(({ input }) => appealWindow(input.actionDay, input.appealDay)),
  rateLimit: publicProcedure
    .input(z.object({ action: z.string().max(40), attemptMinutes: z.array(z.number().min(0).max(1_000_000)).max(1000).default([]), nowMinute: z.number().min(0).max(1_000_000).default(0) }))
    .query(({ input }) => {
      const rule = FOUNDING_RATE_LIMITS.find((r) => r.action === input.action);
      return rule ? checkRateLimit(rule, input.attemptMinutes, input.nowMinute) : { allowed: false, used: 0, limit: 0, retryAfterMinutes: 0, unknownAction: true as const };
    }),
  accessibility: publicProcedure.query(() => ({ screens: FOUNDING_SCREEN_CONTRACTS, issues: auditAccessibility(FOUNDING_SCREEN_CONTRACTS), trustLabel: "simulation" as const })),
});
