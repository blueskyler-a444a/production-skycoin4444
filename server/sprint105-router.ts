import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { ONBOARDING_STEPS } from "@shared/onboarding-journey";
import { runHopeHubTurn, searchEcosystem } from "./hope-hub";
import {
  addHopeHubBlockPattern,
  deleteHopeHubHistory,
  getHopeHubCostDashboard,
  getHopeHubPrefs,
  listHopeHubHistory,
  resolveHopeHubActor,
  setHopeHubPrefs,
} from "./hope-hub-store";
import { getOnboardingState, saveOnboardingState } from "./onboarding-store";
import { getInvestorPortalPayload, saveInvestorCost, saveInvestorSection } from "./investors-store";
import { cancelSkyPlus, createSkyPlusCheckout, getSkyPlusStatus, skyPlusPublicConfig } from "./sky-plus-store";
import { createDeveloperApiKey, developerApiUsageStats, listDeveloperApiKeys, revokeDeveloperApiKey } from "./developer-api";
import { getShopSellable } from "@shared/shop-checkout";
import * as shopStore from "./shop-checkout-store";

function actorFromCtx(ctx: { user?: { id: number } | null; req: { headers: { cookie?: string }; ip?: string }; res?: { cookie?: Function } }) {
  return resolveHopeHubActor({
    userId: ctx.user?.id ?? null,
    cookieHeader: ctx.req.headers.cookie,
    ip: ctx.req.ip,
    setCookie: typeof ctx.res?.cookie === "function" ? ctx.res.cookie.bind(ctx.res) : undefined,
  });
}

export const sprint105Router = router({
  hubChat: publicProcedure
    .input(z.object({
      messageText: z.string().trim().min(1).max(4000),
      conversationHistory: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })).max(10).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const actor = actorFromCtx(ctx);
      return runHopeHubTurn({
        actorKey: actor.actorKey,
        userId: ctx.user?.id ?? null,
        signedIn: Boolean(ctx.user),
        messageText: input.messageText,
        history: input.conversationHistory,
      });
    }),
  hubSearch: publicProcedure
    .input(z.object({ query: z.string().trim().min(1).max(200) }))
    .query(async ({ input }) => ({ results: await searchEcosystem(input.query) })),
  hubHistory: publicProcedure.query(async ({ ctx }) => {
    const actor = actorFromCtx(ctx);
    const prefs = await getHopeHubPrefs(actor.actorKey);
    return { prefs, messages: await listHopeHubHistory(actor.actorKey) };
  }),
  hubSetPrefs: publicProcedure
    .input(z.object({ historyEnabled: z.boolean().optional(), optedOut: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const actor = actorFromCtx(ctx);
      return setHopeHubPrefs(actor.actorKey, input);
    }),
  hubDeleteHistory: publicProcedure.mutation(async ({ ctx }) => {
    const actor = actorFromCtx(ctx);
    return deleteHopeHubHistory(actor.actorKey);
  }),
  hubConfirmCart: publicProcedure
    .input(z.object({ sku: z.string().min(1).max(64), quantity: z.number().int().min(1).max(10).default(1) }))
    .mutation(async ({ ctx, input }) => {
      const product = getShopSellable(input.sku);
      if (!product) return { success: false as const, message: "Unknown product." };
      if (ctx.user) {
        const current = await shopStore.getAccountCart(ctx.user.id);
        const lines = [...current];
        const existing = lines.find((line) => line.sku === input.sku);
        if (existing) existing.quantity = Math.min(10, existing.quantity + input.quantity);
        else lines.push({ sku: input.sku, quantity: input.quantity });
        await shopStore.saveAccountCart(ctx.user.id, lines);
        return { success: true as const, message: `${product.title} added to your cart.`, href: "/shop/cart" };
      }
      return {
        success: true as const,
        guest: true as const,
        line: { sku: product.sku, quantity: input.quantity },
        message: `${product.title} is ready to add. Confirm on this device to save it in the guest cart.`,
        href: "/shop/cart",
      };
    }),
  hubCostDashboard: adminProcedure.query(() => getHopeHubCostDashboard()),
  hubAddBlock: adminProcedure
    .input(z.object({ pattern: z.string().trim().min(2).max(120) }))
    .mutation(({ input }) => addHopeHubBlockPattern(input.pattern)),

  onboardingGet: publicProcedure.query(async ({ ctx }) => {
    const actor = actorFromCtx(ctx);
    const state = await getOnboardingState({ actorKey: actor.actorKey, userId: ctx.user?.id ?? null });
    return { ...state, signedIn: Boolean(ctx.user), steps: ONBOARDING_STEPS };
  }),
  onboardingSave: publicProcedure
    .input(z.object({
      step: z.enum(["signup", "hope", "interests", "activity", "dashboard"]).optional(),
      interests: z.array(z.string()).max(5).optional(),
      completed: z.boolean().optional(),
      skipped: z.boolean().optional(),
      firstActivityHref: z.string().max(200).nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const actor = actorFromCtx(ctx);
      return saveOnboardingState({ actorKey: actor.actorKey, userId: ctx.user?.id ?? null, ...input });
    }),

  investorsPublic: publicProcedure.query(() => getInvestorPortalPayload()),
  investorsSaveSection: adminProcedure
    .input(z.object({ section: z.string().trim().min(1).max(64), body: z.string().trim().min(1).max(8000) }))
    .mutation(({ ctx, input }) => saveInvestorSection(input.section, input.body, ctx.user!.id)),
  investorsSaveCost: adminProcedure
    .input(z.object({
      label: z.string().trim().min(1).max(120),
      amountUsd: z.number().min(0).max(10_000_000),
      period: z.string().trim().min(1).max(40),
      notes: z.string().max(400).optional(),
    }))
    .mutation(({ input }) => saveInvestorCost(input)),

  plusConfig: publicProcedure.query(() => skyPlusPublicConfig()),
  plusStatus: protectedProcedure.query(({ ctx }) => getSkyPlusStatus(ctx.user.id)),
  plusCheckout: protectedProcedure.mutation(({ ctx }) => createSkyPlusCheckout({
    userId: ctx.user.id,
    email: ctx.user.email,
    origin: ctx.req.headers.origin,
  })),
  plusCancel: protectedProcedure.mutation(({ ctx }) => cancelSkyPlus(ctx.user.id)),

  developerKeys: protectedProcedure.query(({ ctx }) => listDeveloperApiKeys(ctx.user.id)),
  developerCreateKey: protectedProcedure
    .input(z.object({ name: z.string().trim().min(1).max(80) }))
    .mutation(({ ctx, input }) => createDeveloperApiKey(ctx.user.id, input.name)),
  developerRevokeKey: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ ctx, input }) => revokeDeveloperApiKey(ctx.user.id, input.id)),
  developerUsage: protectedProcedure.query(({ ctx }) => developerApiUsageStats(ctx.user.id)),
});
