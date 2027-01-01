import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  InMemoryPersistenceRepository, isDemoWave1User, persistenceAudit,
  receiptHash, selectPersistenceMode, wave1UserId,
  type PersistenceRepository,
} from "@shared/persistence";
import { WAVE1_AREAS, WAVE1_DEPTH, type Wave1Area } from "@shared/wave1-depth";
import { getDb } from "./db";
import { DrizzlePersistenceRepository } from "./wave1-drizzle-repository";

/**
 * Wave 1 live-data router over the persistence layer.
 * Simulation only: simulated credits, trust label always "simulation".
 *
 * Per-user scoping: authenticated users get their own ledger namespace
 * (user:<id>); unauthenticated public reads see the shared demo
 * namespace, and mutations require auth, so the demo ledger is
 * effectively read-only. Idempotency keys are additionally prefixed
 * with the user namespace before they reach the repository.
 *
 * Durability: in-memory unless staging has hand-applied and verified
 * the manual Wave 1 migration and opted in via WAVE1_PERSISTENCE=drizzle
 * + WAVE1_MIGRATION_VERIFIED=true (selectPersistenceMode, fail-closed).
 * The overview reports the active mode honestly; durable=false means
 * state resets on restart and must not be presented as durable.
 */
const persistenceMode = selectPersistenceMode(process.env);
let repoPromise: Promise<PersistenceRepository> | null = null;
function getRepo(): Promise<PersistenceRepository> {
  repoPromise ??= (async () => {
    if (persistenceMode.mode === "drizzle") {
      const db = await getDb();
      if (db) return new DrizzlePersistenceRepository(db);
      console.warn("[wave1] drizzle mode selected but database unavailable; using in-memory fallback");
    } else if (process.env.WAVE1_PERSISTENCE === "drizzle") {
      console.warn(`[wave1] ${persistenceMode.reason}`);
    }
    return new InMemoryPersistenceRepository();
  })();
  return repoPromise;
}

const seededUsers = new Set<string>();
async function ensureSeed(repo: PersistenceRepository, userId: string): Promise<void> {
  if (seededUsers.has(userId)) return;
  seededUsers.add(userId);
  // Idempotent per user: replaying after a restart is a no-op in either
  // repository implementation.
  await repo.appendLedger({
    id: `seed-${receiptHash(userId, "welcome")}`, userId, area: "shop", kind: "earn",
    amountCredits: 1000, reason: "welcome credits (simulated)",
    idempotencyKey: `seed-welcome:${userId}`, at: Date.now(),
  });
}

const areaSchema = z.enum(WAVE1_AREAS);
const fail = (error: unknown): never => {
  throw new TRPCError({
    code: "BAD_REQUEST",
    message: error instanceof Error ? error.message : "Wave 1 action failed",
  });
};

async function overview(userId: string) {
  const repo = await getRepo();
  await ensureSeed(repo, userId);
  const [balance, ledger, entitlements, notifications] = await Promise.all([
    repo.balanceCredits(userId),
    repo.ledgerFor(userId),
    repo.entitlementsFor(userId),
    repo.notificationsFor(userId),
  ]);
  return {
    trustLabel: "simulation" as const,
    durable: persistenceMode.durable,
    persistenceMode: persistenceMode.mode,
    persistenceReason: persistenceMode.reason,
    scope: isDemoWave1User(userId) ? ("demo" as const) : ("user" as const),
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
    audit: await persistenceAudit(repo, userId),
  };
}

export const wave1Router = router({
  overview: publicProcedure.query(({ ctx }) => overview(wave1UserId(ctx.user?.id))),
  area: publicProcedure
    .input(z.object({ area: areaSchema }))
    .query(async ({ ctx, input }) => {
      const data = await overview(wave1UserId(ctx.user?.id));
      return {
        ...data.areas.find((a) => a.area === (input.area as Wave1Area)),
        balanceCredits: data.balanceCredits,
        trustLabel: data.trustLabel,
      };
    }),
  checkout: protectedProcedure
    .input(z.object({
      items: z.array(z.object({
        itemId: z.string().min(1).max(64),
        area: areaSchema,
        priceCredits: z.number().int().positive().max(100_000),
      })).min(1).max(20),
      idempotencyKey: z.string().min(8).max(64),
    }))
    .mutation(async ({ ctx, input }) => {
      const repo = await getRepo();
      const userId = wave1UserId(ctx.user.id);
      await ensureSeed(repo, userId);
      try {
        return await repo.checkout(userId, input.items, `${userId}:${input.idempotencyKey}`);
      } catch (error) { return fail(error); }
    }),
  give: protectedProcedure
    .input(z.object({
      amountCredits: z.number().int().positive().max(10_000),
      idempotencyKey: z.string().min(8).max(64),
    }))
    .mutation(async ({ ctx, input }) => {
      const repo = await getRepo();
      const userId = wave1UserId(ctx.user.id);
      await ensureSeed(repo, userId);
      try {
        if ((await repo.balanceCredits(userId)) < input.amountCredits)
          throw new Error("insufficient simulated credits");
        const scopedKey = `${userId}:${input.idempotencyKey}`;
        const entry = await repo.appendLedger({
          id: `give-${receiptHash(userId, input.idempotencyKey)}`, userId, area: "charity",
          kind: "give", amountCredits: input.amountCredits,
          reason: "charity gift (simulated)", idempotencyKey: scopedKey,
          at: Date.now(),
        });
        await repo.appendReceipt("charity", JSON.stringify({ entry: entry.id, amount: input.amountCredits }));
        return { entry, balanceCredits: await repo.balanceCredits(userId) };
      } catch (error) { return fail(error); }
    }),
  grantAgent: protectedProcedure
    .input(z.object({
      agentId: z.string().min(1).max(64),
      scope: z.enum(["read", "draft", "routine-within-cap"]),
      capCredits: z.number().int().positive().max(10_000),
      ttlMinutes: z.number().int().positive().max(1440),
    }))
    .mutation(async ({ ctx, input }) => {
      const repo = await getRepo();
      const userId = wave1UserId(ctx.user.id);
      try {
        return await repo.createGrant({
          id: `grant-${receiptHash(userId, input.agentId)}-${Date.now().toString(36)}`,
          userId,
          agentId: input.agentId, scope: input.scope, capCredits: input.capCredits,
          spentCredits: 0, expiresAt: Date.now() + input.ttlMinutes * 60_000,
        });
      } catch (error) { return fail(error); }
    }),
  ledger: publicProcedure.query(async ({ ctx }) => {
    const repo = await getRepo();
    const userId = wave1UserId(ctx.user?.id);
    await ensureSeed(repo, userId);
    return repo.ledgerFor(userId);
  }),
  audit: publicProcedure.query(async ({ ctx }) => {
    const repo = await getRepo();
    const userId = wave1UserId(ctx.user?.id);
    await ensureSeed(repo, userId);
    return persistenceAudit(repo, userId);
  }),
});
