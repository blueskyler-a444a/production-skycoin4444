import { describe, expect, it } from "vitest";
import { InMemoryPersistenceRepository, persistenceAudit } from "./persistence";

const seed = async (credits = 1000) => {
  const repo = new InMemoryPersistenceRepository();
  await repo.appendLedger({
    id: "seed", userId: "u1", area: "shop", kind: "earn", amountCredits: credits,
    reason: "welcome credits (simulated)", idempotencyKey: "seed-u1", at: Date.now(),
  });
  return repo;
};

describe("persistence invariants", () => {
  it("derives balance from ledger and dedupes idempotency keys", async () => {
    const repo = await seed(500);
    await repo.appendLedger({
      id: "dup", userId: "u1", area: "shop", kind: "earn", amountCredits: 500,
      reason: "welcome credits (simulated)", idempotencyKey: "seed-u1", at: Date.now(),
    });
    expect(await repo.balanceCredits("u1")).toBe(500);
  });

  it("checkout is transactional with fee/charity split and entitlements", async () => {
    const repo = await seed(1000);
    const result = await repo.checkout("u1", [
      { itemId: "course-1", area: "skyschool", priceCredits: 200 },
      { itemId: "badge-1", area: "shop", priceCredits: 100 },
    ], "order-key-1");
    expect(result.feeCredits).toBe(15);
    expect(result.charityCredits).toBe(6);
    expect(result.totalCredits).toBe(321);
    expect(result.balanceAfter).toBe(679);
    expect(result.entitlements).toHaveLength(2);
    // Replay is a no-op.
    const replay = await repo.checkout("u1", [
      { itemId: "course-1", area: "skyschool", priceCredits: 200 },
    ], "order-key-1");
    expect(replay.orderId).toBe(result.orderId);
    expect(await repo.balanceCredits("u1")).toBe(679);
    expect(await persistenceAudit(repo, "u1")).toEqual([]);
  });

  it("failed checkout changes nothing", async () => {
    const repo = await seed(50);
    await expect(repo.checkout("u1", [
      { itemId: "course-1", area: "skyschool", priceCredits: 200 },
    ], "order-key-2")).rejects.toThrow(/insufficient/);
    expect(await repo.balanceCredits("u1")).toBe(50);
    expect(await repo.entitlementsFor("u1")).toEqual([]);
  });

  it("agent grants enforce cap, expiry, and revocation; gated scopes unrepresentable", async () => {
    const repo = await seed();
    const grant = await repo.createGrant({
      id: "g1", userId: "u1", agentId: "hope", scope: "routine-within-cap",
      capCredits: 100, spentCredits: 0, expiresAt: Date.now() + 60_000,
    });
    await repo.spendGrant(grant.id, 60);
    await expect(repo.spendGrant(grant.id, 50)).rejects.toThrow(/cap/);
    await repo.revokeGrant(grant.id);
    await expect(repo.spendGrant(grant.id, 1)).rejects.toThrow(/revoked/);
  });

  it("receipt chain verifies and snapshots reject stale/corrupt state", async () => {
    const repo = await seed();
    await repo.appendReceipt("hope", JSON.stringify({ brief: "today" }));
    await repo.saveSnapshot({ userId: "u1", namespace: "paper-trading", version: 2, payloadJson: "{}", updatedAt: Date.now() });
    await expect(repo.saveSnapshot({
      userId: "u1", namespace: "paper-trading", version: 1, payloadJson: "{}", updatedAt: Date.now(),
    })).rejects.toThrow(/stale/);
    await expect(repo.saveSnapshot({
      userId: "u1", namespace: "paper-trading", version: 3, payloadJson: "not-json", updatedAt: Date.now(),
    })).rejects.toThrow();
    expect(await persistenceAudit(repo, "u1")).toEqual([]);
  });

  it("quiet-hours notifications are held, not dropped", async () => {
    const repo = await seed();
    const n = await repo.notify({
      id: "n1", userId: "u1", area: "skychat", kind: "mention",
      quietHoursRespected: false, delivered: true, at: Date.now(),
    });
    expect(n.delivered).toBe(false);
    expect(await repo.notificationsFor("u1")).toHaveLength(1);
  });
});

import {
  checkoutTotals, isDemoWave1User, selectPersistenceMode, wave1UserId,
} from "./persistence";

describe("per-user scoping", () => {
  it("maps authenticated users to their own namespace, guests to demo", () => {
    expect(wave1UserId(42)).toBe("user:42");
    expect(wave1UserId("abc")).toBe("user:abc");
    expect(wave1UserId(null)).toBe("demo-skyler");
    expect(wave1UserId(undefined)).toBe("demo-skyler");
    expect(isDemoWave1User(wave1UserId(null))).toBe(true);
    expect(isDemoWave1User(wave1UserId(42))).toBe(false);
  });

  it("same idempotency key for two users neither replays nor leaks", async () => {
    const repo = new InMemoryPersistenceRepository();
    for (const userId of ["user:1", "user:2"]) {
      await repo.appendLedger({
        id: `seed-${userId}`, userId, area: "shop", kind: "earn", amountCredits: 1000,
        reason: "welcome credits (simulated)", idempotencyKey: "seed-welcome", at: Date.now(),
      });
    }
    expect(await repo.balanceCredits("user:1")).toBe(1000);
    expect(await repo.balanceCredits("user:2")).toBe(1000);
    const first = await repo.checkout("user:1", [{ itemId: "badge-1", area: "shop", priceCredits: 100 }], "same-key");
    const second = await repo.checkout("user:2", [{ itemId: "badge-1", area: "shop", priceCredits: 100 }], "same-key");
    expect(second.orderId).not.toBe(first.orderId);
    expect(await repo.balanceCredits("user:1")).toBe(893);
    expect(await repo.balanceCredits("user:2")).toBe(893);
    expect(await repo.ledgerFor("user:1")).toHaveLength(4);
    expect(await persistenceAudit(repo, "user:1")).toEqual([]);
    expect(await persistenceAudit(repo, "user:2")).toEqual([]);
  });

  it("checkoutTotals matches the transactional split", () => {
    expect(checkoutTotals([
      { itemId: "a", area: "shop", priceCredits: 200 },
      { itemId: "b", area: "shop", priceCredits: 100 },
    ])).toEqual({ subtotalCredits: 300, feeCredits: 15, charityCredits: 6, totalCredits: 321 });
  });
});

describe("persistence mode selection (fail-closed)", () => {
  it("defaults to in-memory, non-durable", () => {
    expect(selectPersistenceMode({})).toMatchObject({ mode: "memory", durable: false });
  });
  it("refuses drizzle without DATABASE_URL", () => {
    expect(selectPersistenceMode({ WAVE1_PERSISTENCE: "drizzle", WAVE1_MIGRATION_VERIFIED: "true" }))
      .toMatchObject({ mode: "memory", durable: false });
  });
  it("refuses drizzle until the manual migration is verified in staging", () => {
    expect(selectPersistenceMode({ WAVE1_PERSISTENCE: "drizzle", DATABASE_URL: "mysql://staging" }))
      .toMatchObject({ mode: "memory", durable: false });
  });
  it("selects drizzle only with explicit opt-in, database, and verified migration", () => {
    expect(selectPersistenceMode({
      WAVE1_PERSISTENCE: "drizzle", DATABASE_URL: "mysql://staging",
      WAVE1_MIGRATION_VERIFIED: "true",
    })).toMatchObject({ mode: "drizzle", durable: true });
  });
});
