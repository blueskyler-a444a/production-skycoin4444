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
} from "./trust-store";

export const operatorRouter = router({
  settings: adminProcedure.query(async () => getRuntimeSettings()),
  updateSettings: adminProcedure
    .input(z.object({
      maintenanceBanner: z.boolean().optional(),
      maintenanceMessage: z.string().max(240).optional(),
      boardsReadOnly: z.boolean().optional(),
      faucetPaused: z.boolean().optional(),
      wagerPaused: z.boolean().optional(),
      registrationOpen: z.boolean().optional(),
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
    return {
      token: SKY444T_TOKEN,
      snapshot,
      dailyRewardCap: settings.dailyRewardCap,
      sandbox: true,
      disclaimer: SKY444T_TOKEN.disclaimer,
    };
  }),
  audit: adminProcedure.query(async () => listAdminAudit(50)),
  ping: adminProcedure.query(({ ctx }) => {
    if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
    return { ok: true as const, role: ctx.user.role };
  }),
});
