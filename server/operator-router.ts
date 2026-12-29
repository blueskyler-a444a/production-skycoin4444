import { isFinancialMasterOverride } from "@shared/token-features";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, router } from "./_core/trpc";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";
import * as store from "./ecosystem-pillars-store";
import {
  getRuntimeSettings,
  listAdminAudit,
  listSandboxDisputes,
  listShopModeration,
  moderateShopListing,
  openSandboxDispute,
  resolveSandboxDispute,
  revokeSessions,
  searchDirectory,
  setSuspended,
  setThreadFlags,
  setUserRole,
  updateRuntimeSettings,
  warnUser,
} from "./trust-store";
import { isPgpRegistrationEnabled } from "./_core/pgp-flag";
import { adjustUserSky444tBalance, getImpactSummary } from "./ecosystem-pillars-store";
import { getHopeAiUnitEconomics } from "./dropship-store";
import * as db from "./db";

export const operatorRouter = router({
  settings: adminProcedure.query(async () => getRuntimeSettings()),
  updateSettings: adminProcedure
    .input(z.object({
      maintenanceBanner: z.boolean().optional(),
      maintenanceMessage: z.string().max(240).optional(),
      announcementMessage: z.string().max(240).optional(),
      boardsReadOnly: z.boolean().optional(),
      siteReadOnly: z.boolean().optional(),
      faucetPaused: z.boolean().optional(),
      wagerPaused: z.boolean().optional(),
      registrationOpen: z.boolean().optional(),
      financialFeaturesPaused: z.boolean().optional(),
      dailyRewardCap: z.number().int().min(0).max(10_000).optional(),
    }))
    .mutation(async ({ ctx, input }) => updateRuntimeSettings(input, ctx.user.id)),
  directory: adminProcedure
    .input(z.object({ query: z.string().max(80).default("") }).optional())
    .query(async ({ input }) => searchDirectory(input?.query ?? "")),
  setRole: adminProcedure
    .input(z.object({
      userId: z.number().int().positive(),
      role: z.enum(["user", "admin", "creator", "moderator"]),
    }))
    .mutation(async ({ ctx, input }) => setUserRole(input.userId, input.role, ctx.user.id)),
  suspend: adminProcedure
    .input(z.object({ userId: z.number().int().positive(), suspended: z.boolean() }))
    .mutation(async ({ ctx, input }) => setSuspended(input.userId, input.suspended, ctx.user.id)),
  warnUser: adminProcedure
    .input(z.object({ userId: z.number().int().positive(), reason: z.string().min(3).max(240).default("Operator warning.") }))
    .mutation(async ({ ctx, input }) => warnUser(input.userId, ctx.user.id, input.reason)),
  adjustBalance: adminProcedure
    .input(z.object({
      userId: z.number().int().positive(),
      delta: z.number().int().refine(value => value !== 0, "Adjustment must be non-zero."),
      reason: z.string().min(3).max(120),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await adjustUserSky444tBalance(input.userId, input.delta, `adminAdjust:${input.reason}`, `admin:${ctx.user.id}`);
      const { writeAdminAudit } = await import("./trust-store");
      await writeAdminAudit(ctx.user.id, "user.balance", { userId: input.userId, delta: input.delta, reason: input.reason, balance: result.balance });
      return result;
    }),
  siteControls: adminProcedure.query(async () => {
    const settings = await getRuntimeSettings();
    const skyPulse = await (await import("./services/skyPulseStore")).getSkyPulseRuntime();
    return {
      settings,
      pgpRegistrationEnvEnabled: isPgpRegistrationEnabled(),
      pgpRegistrationLive: isPgpRegistrationEnabled() && settings.registrationOpen,
      financialFeaturesEnvEnabled: isFinancialMasterOverride(),
      financialFeaturesLive: isFinancialMasterOverride() && !settings.financialFeaturesPaused,
      skyPulseAutopostEnvEnabled: process.env.ENABLE_SKYPULSE_AUTOPOST === "true",
      skyPulseAutopostLive: Boolean(skyPulse.enabled),
    };
  }),
  economyKpis: adminProcedure.query(async () => {
    const snapshot = await store.getTreasurySnapshot(null);
    const charity = await getImpactSummary();
    const hope = await getHopeAiUnitEconomics();
    const audit = await listAdminAudit(20);
    return {
      giveawayPoolTotal: snapshot.split.communityRewardsPool,
      giveawayPoolRemaining: snapshot.communityRewardsRemaining,
      salePoolTotal: snapshot.split.tokenStorePool,
      salePoolRemaining: snapshot.tokenStoreRemaining,
      salePriceUsd: snapshot.utilityCreditUsd,
      charityImpactPoints: charity.totalPoints,
      charitySplitPercent: 10,
      hopeAi: hope,
      recentAudit: audit,
      sandbox: true,
    };
  }),
  contentReports: adminProcedure
    .input(z.object({ status: z.enum(["pending", "reviewed", "actioned", "dismissed"]).optional(), limit: z.number().int().min(1).max(100).default(50) }).optional())
    .query(async ({ input }) => db.getContentReports({ status: input?.status ?? "pending", limit: input?.limit ?? 50 })),
  reviewReport: adminProcedure
    .input(z.object({
      reportId: z.number().int().positive(),
      action: z.enum(["dismiss", "remove", "warn"]),
      targetUserId: z.number().int().positive().optional(),
      reason: z.string().max(240).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (input.action === "warn") {
        if (input.targetUserId) await warnUser(input.targetUserId, ctx.user.id, input.reason || "Warned from content report.");
        return db.resolveContentReport({ reportId: input.reportId, moderatorId: ctx.user.id, action: "dismiss" });
      }
      return db.resolveContentReport({
        reportId: input.reportId,
        moderatorId: ctx.user.id,
        action: input.action === "remove" ? "remove" : "dismiss",
      });
    }),
  revokeSessions: adminProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => revokeSessions(input.userId, ctx.user.id)),
  moderateThread: adminProcedure
    .input(z.object({
      threadId: z.number().int().positive(),
      pinned: z.boolean().optional(),
      locked: z.boolean().optional(),
      hidden: z.boolean().optional(),
      reason: z.string().max(240).default("Operator board action."),
    }))
    .mutation(async ({ ctx, input }) => setThreadFlags(input.threadId, input, ctx.user.id, input.reason)),
  shopQueue: adminProcedure.query(async () => listShopModeration()),
  moderateListing: adminProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      vendorFingerprint: z.string().min(8).max(80),
      verified: z.boolean().optional(),
      flagged: z.boolean().optional(),
      note: z.string().max(240).optional(),
    }))
    .mutation(async ({ ctx, input }) => moderateShopListing({ ...input, actorUserId: ctx.user.id })),
  disputes: adminProcedure.query(async () => listSandboxDisputes()),
  openDispute: adminProcedure
    .input(z.object({ summary: z.string().min(3).max(240), sku: z.string().max(64).optional() }))
    .mutation(async ({ ctx, input }) => openSandboxDispute(input.summary, ctx.user.id, input.sku)),
  resolveDispute: adminProcedure
    .input(z.object({ id: z.number().int().positive(), resolution: z.string().min(3).max(240) }))
    .mutation(async ({ ctx, input }) => resolveSandboxDispute(input.id, input.resolution, ctx.user.id)),
  treasury: adminProcedure.query(async () => {
    const snapshot = await store.getTreasurySnapshot(null);
    const settings = await getRuntimeSettings();
    const charity = await getImpactSummary();
    return {
      token: SKY444T_TOKEN,
      snapshot,
      dailyRewardCap: settings.dailyRewardCap,
      charityImpactPoints: charity.totalPoints,
      sandbox: true,
      disclaimer: SKY444T_TOKEN.disclaimer,
    };
  }),
  audit: adminProcedure.query(async () => listAdminAudit(50)),
  ping: adminProcedure.query(({ ctx }) => {
    if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
    return { ok: true as const, role: ctx.user.role };
  }),
  skyPulseStatus: adminProcedure.query(async () => {
    const { getSkyPulseRuntime, listSkyPulseAudit } = await import("./services/skyPulseStore");
    const { SKY_PULSE_PERSONAS } = await import("./services/skyPulseEngine");
    const { SKY_PULSE_CADENCE, skyPulseSchedulerState } = await import("./services/skyPulseScheduler");
    const runtime = await getSkyPulseRuntime();
    return {
      runtime,
      personas: SKY_PULSE_PERSONAS.map(persona => ({
        ...persona,
        enabled: runtime.personasEnabled[persona.id] !== false,
      })),
      history: await listSkyPulseAudit(20),
      cadenceWindows: SKY_PULSE_CADENCE,
      scheduler: skyPulseSchedulerState(),
      envDefault: process.env.ENABLE_SKYPULSE_AUTOPOST === "true",
    };
  }),
  skyPulseUpdate: adminProcedure
    .input(z.object({
      enabled: z.boolean().optional(),
      cadence: z.enum(["chill", "normal", "lively"]).optional(),
      boardsThreads: z.boolean().optional(),
      boardsReplies: z.boolean().optional(),
      socialPosts: z.boolean().optional(),
      socialReplies: z.boolean().optional(),
      reactions: z.boolean().optional(),
      reels: z.boolean().optional(),
      litty: z.boolean().optional(),
      personasEnabled: z.record(z.string(), z.boolean()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { updateSkyPulseRuntime } = await import("./services/skyPulseStore");
      return updateSkyPulseRuntime(input, ctx.user.id);
    }),
  skyPulseGenerateNow: adminProcedure
    .input(z.object({
      surface: z.enum([
        "mix",
        "boards-thread",
        "boards-reply",
        "social",
        "social-comment",
        "social-react",
        "reel-comment",
        "litty-thread",
        "litty-reply",
        "squads",
        "gaming",
        "arcade",
        "school",
        "charity",
        "karma",
        "board-react",
      ]).default("mix"),
    }).optional())
    .mutation(async ({ ctx, input }) => {
      const { generateAndPublishPulse } = await import("./services/skyPulseStore");
      return generateAndPublishPulse({
        surface: input?.surface ?? "mix",
        actorUserId: ctx.user.id,
      });
    }),
  aiStatus: adminProcedure.query(async () => {
    const { resolveLlmConfig } = await import("./_core/llm-config");
    const { getLlmRuntimeStats } = await import("./_core/llm-stats");
    return getLlmRuntimeStats(resolveLlmConfig());
  }),
  skyPulseBurst: adminProcedure
    .input(z.object({
      count: z.number().int().min(1).max(8).default(4),
    }).optional())
    .mutation(async ({ ctx, input }) => {
      const { generateAndPublishBurst } = await import("./services/skyPulseStore");
      return generateAndPublishBurst({
        count: input?.count ?? 4,
        actorUserId: ctx.user.id,
      });
    }),
});
