import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  InMemoryPersistenceRepository,
  persistenceAudit,
  type PersistenceRepository,
} from "@shared/persistence";
import { WAVE1_AREAS, WAVE1_DEPTH, type Wave1Area } from "@shared/wave1-depth";

/**
 * Wave 1 live-data router over the persistence layer.
 * Simulation only: simulated credits, trust label always "simulation".
 * Repository is in-memory until staging wires the Drizzle implementation
 * (drizzle/schema-wave1.ts) behind this same interface; state therefore
 * resets on restart and must not be presented as durable yet.
 */
const repo: PersistenceRepository = new InMemoryPersistenceRepository();
const DEMO_USER = "demo-skyler";
let seeded = false;

async function ensureSeed(): Promise<void> {
  if (seeded) return;
  seeded = true;
  await repo.appendLedger({
    id: "seed-welcome", userId: DEMO_USER, area: "shop", kind: "earn",
    amountCredits: 1000, reason: "welcome credits (simulated)",
    idempotencyKey: "seed-welcome-demo", at: Date.now(),
  });
}

const areaSchema = z.enum(WAVE1_AREAS);
const fail = (error: unknown): never => {
  throw new TRPCError({
    code: "BAD_REQUEST",
    message: error instanceof Error ? error.message : "Wave 1 action failed",
  });
};

async function overview() {
  await ensureSeed();
  const [balance, ledger, entitlements, notifications] = await Promise.all([
    repo.balanceCredits(DEMO_USER),
    repo.ledgerFor(DEMO_USER),
    repo.entitlementsFor(DEMO_USER),
    repo.notificationsFor(DEMO_USER),
  ]);
  return {
    trustLabel: "simulation" as const,
    durable: false,
    balanceCredits: balance,
    areas: WAVE1_DEPTH.map((row) => ({
      area: row.area,
      workflow: row.workflow,
      qualityMetric: row.qualityMetric,
      trustLabel: row.trustLabel,
      ledgerEntries: ledger.filter((e) => e.area === row.area).length,
      entitlements: entitlements.filter((e) => e.area === row.area).length,
    })),
    recentLedger: ledger.slice(-20).reverse(),
    entitlements,
    notifications: notifications.slice(-20).reverse(),
    audit: await persistenceAudit(repo, DEMO_USER),
  };
}

export const wave1Router = router({
  overview: publicProcedure.query(overview),
  area: publicProcedure
    .input(z.object({ area: areaSchema }))
    .query(async ({ input }) => {
      const data = await overview();
      return {
        ...data.areas.find((a) => a.area === (input.area as Wave1Area)),
        balanceCredits: data.balanceCredits,
        trustLabel: data.trustLabel,
      };
    }),
  checkout: protectedProcedure
    .input(z.object({
      items: z.array(z.object({
        itemId: z.string().min(1).max(128),
        area: areaSchema,
        priceCredits: z.number().int().positive().max(100_000),
      })).min(1).max(20),
      idempotencyKey: z.string().min(8).max(128),
    }))
    .mutation(async ({ input }) => {
      await ensureSeed();
      try {
        return await repo.checkout(DEMO_USER, input.items, input.idempotencyKey);
      } catch (error) { return fail(error); }
    }),
  give: protectedProcedure
    .input(z.object({
      amountCredits: z.number().int().positive().max(10_000),
      idempotencyKey: z.string().min(8).max(128),
    }))
    .mutation(async ({ input }) => {
      await ensureSeed();
      try {
        if ((await repo.balanceCredits(DEMO_USER)) < input.amountCredits)
          throw new Error("insufficient simulated credits");
        const entry = await repo.appendLedger({
          id: `give-${input.idempotencyKey}`, userId: DEMO_USER, area: "charity",
          kind: "give", amountCredits: input.amountCredits,
          reason: "charity gift (simulated)", idempotencyKey: input.idempotencyKey,
          at: Date.now(),
        });
        await repo.appendReceipt("charity", JSON.stringify({ entry: entry.id, amount: input.amountCredits }));
        return { entry, balanceCredits: await repo.balanceCredits(DEMO_USER) };
      } catch (error) { return fail(error); }
    }),
  grantAgent: protectedProcedure
    .input(z.object({
      agentId: z.string().min(1).max(64),
      scope: z.enum(["read", "draft", "routine-within-cap"]),
      capCredits: z.number().int().positive().max(10_000),
      ttlMinutes: z.number().int().positive().max(1440),
    }))
    .mutation(async ({ input }) => {
      try {
        return await repo.createGrant({
          id: `grant-${Date.now().toString(36)}`, userId: DEMO_USER,
          agentId: input.agentId, scope: input.scope, capCredits: input.capCredits,
          spentCredits: 0, expiresAt: Date.now() + input.ttlMinutes * 60_000,
        });
      } catch (error) { return fail(error); }
    }),
  ledger: publicProcedure.query(async () => {
    await ensureSeed();
    return repo.ledgerFor(DEMO_USER);
  }),
  audit: publicProcedure.query(async () => {
    await ensureSeed();
    return persistenceAudit(repo, DEMO_USER);
  }),
});
