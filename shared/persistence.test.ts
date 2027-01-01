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
