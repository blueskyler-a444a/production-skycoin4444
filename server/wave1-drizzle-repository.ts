import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  wave1AgentGrants, wave1Entitlements, wave1Ledger, wave1Notifications,
  wave1Receipts, wave1StateSnapshots,
} from "../drizzle/schema-wave1";
import type { getDb } from "./db";
import {
  assertPersistenceSafeText, assertSimulatedCredits, checkoutTotals,
  LEDGER_CREDIT_KINDS, receiptHash, validateCheckoutItems, validateLedgerEntry,
  type AgentGrant, type CheckoutItem, type CheckoutResult, type Entitlement,
  type PersistedLedgerEntry, type PersistedNotification, type PersistenceRepository,
  type Receipt, type StateSnapshot,
} from "@shared/persistence";
import type { Wave1Area } from "@shared/wave1-depth";

/**
 * Drizzle/MySQL implementation of PersistenceRepository over the Wave 1
 * tables (drizzle/schema-wave1.ts).
 *
 * This is NOT wired in by default. The manual migration
 * (drizzle/manual/0058_wave1_persistence.sql) broke CI when auto-applied,
 * so the router only selects this repository when staging has applied
 * and verified that migration by hand and set WAVE1_PERSISTENCE=drizzle
 * plus WAVE1_MIGRATION_VERIFIED=true (see selectPersistenceMode).
 * Simulated credits only; no production database, payments, custody,
 * minting, mainnet, gambling, pumping, or fake engagement.
 */
export type Wave1Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(++seq).toString(36)}`;

type LedgerRow = typeof wave1Ledger.$inferSelect;
const toLedgerEntry = (row: LedgerRow): PersistedLedgerEntry => ({
  id: row.id, userId: row.userId, area: row.area, kind: row.kind,
  amountCredits: row.amountCredits, reason: row.reason,
  idempotencyKey: row.idempotencyKey,
  ...(row.orderId ? { orderId: row.orderId } : {}),
  at: row.createdAt.getTime(),
});
const ledgerValues = (entry: PersistedLedgerEntry) => ({
  id: entry.id, userId: entry.userId, area: entry.area, kind: entry.kind,
  amountCredits: entry.amountCredits, reason: entry.reason,
  idempotencyKey: entry.idempotencyKey, orderId: entry.orderId ?? null,
  createdAt: new Date(entry.at),
});

export class DrizzlePersistenceRepository implements PersistenceRepository {
  constructor(private readonly db: Wave1Db) {}

  async appendLedger(entry: PersistedLedgerEntry): Promise<PersistedLedgerEntry> {
    validateLedgerEntry(entry);
    const [existing] = await this.db.select().from(wave1Ledger)
      .where(and(eq(wave1Ledger.userId, entry.userId), eq(wave1Ledger.idempotencyKey, entry.idempotencyKey)))
      .limit(1);
    if (existing) return toLedgerEntry(existing);
    await this.db.insert(wave1Ledger).values(ledgerValues(entry));
    return { ...entry };
  }

  async ledgerFor(userId: string, area?: Wave1Area): Promise<PersistedLedgerEntry[]> {
    const rows = await this.db.select().from(wave1Ledger)
      .where(area
        ? and(eq(wave1Ledger.userId, userId), eq(wave1Ledger.area, area))
        : eq(wave1Ledger.userId, userId))
      .orderBy(asc(wave1Ledger.createdAt), asc(wave1Ledger.id));
    return rows.map(toLedgerEntry);
  }

  async balanceCredits(userId: string): Promise<number> {
    const rows = await this.db.select({ kind: wave1Ledger.kind, amount: wave1Ledger.amountCredits })
      .from(wave1Ledger).where(eq(wave1Ledger.userId, userId));
    return rows.reduce(
      (sum, r) => sum + (LEDGER_CREDIT_KINDS.includes(r.kind) ? r.amount : -r.amount), 0,
    );
  }

  async checkout(userId: string, items: CheckoutItem[], idempotencyKey: string): Promise<CheckoutResult> {
    validateCheckoutItems(items);
    const { feeCredits, charityCredits, totalCredits } = checkoutTotals(items);
    // One transaction: replay check, balance check, ledger rows,
    // entitlements, and receipt land together or not at all. The unique
    // idempotency index is the backstop against concurrent replays.
    return this.db.transaction(async (tx) => {
      const [prior] = await tx.select().from(wave1Ledger)
        .where(and(
          eq(wave1Ledger.userId, userId),
          eq(wave1Ledger.idempotencyKey, `${idempotencyKey}:${items[0].itemId}`),
        )).limit(1);
      if (prior?.orderId) {
        const rows = await tx.select().from(wave1Ledger)
          .where(eq(wave1Ledger.orderId, prior.orderId));
        const ents = await tx.select().from(wave1Entitlements)
          .where(eq(wave1Entitlements.sourceOrderId, prior.orderId));
        const fee = rows.filter((r) => r.kind === "fee").reduce((s, r) => s + r.amountCredits, 0);
        const charity = rows.filter((r) => r.kind === "give").reduce((s, r) => s + r.amountCredits, 0);
        return {
          orderId: prior.orderId,
          totalCredits: rows.reduce((s, r) => s + r.amountCredits, 0),
          feeCredits: fee, charityCredits: charity,
          entitlements: ents.map((e) => ({
            id: e.id, userId: e.userId, area: e.area, itemId: e.itemId,
            sourceOrderId: e.sourceOrderId, at: e.createdAt.getTime(),
          })),
          balanceAfter: await this.balanceCredits(userId),
        };
      }
      const balance = await this.balanceCredits(userId);
      if (balance < totalCredits)
        throw new Error(`insufficient simulated credits: have ${balance}, need ${totalCredits}`);
      const orderId = nextId("order");
      const now = Date.now();
      for (const item of items) {
        const entry: PersistedLedgerEntry = {
          id: nextId("led"), userId, area: item.area, kind: "spend",
          amountCredits: item.priceCredits, reason: `checkout ${item.itemId}`,
          idempotencyKey: `${idempotencyKey}:${item.itemId}`, orderId, at: now,
        };
        validateLedgerEntry(entry);
        await tx.insert(wave1Ledger).values(ledgerValues(entry));
      }
      if (feeCredits > 0) await tx.insert(wave1Ledger).values(ledgerValues({
        id: nextId("led"), userId, area: "shop", kind: "fee", amountCredits: feeCredits,
        reason: "shop fee (simulated)", idempotencyKey: `${idempotencyKey}:fee`, orderId, at: now,
      }));
      if (charityCredits > 0) await tx.insert(wave1Ledger).values(ledgerValues({
        id: nextId("led"), userId, area: "charity", kind: "give", amountCredits: charityCredits,
        reason: "checkout charity split (simulated)",
        idempotencyKey: `${idempotencyKey}:charity`, orderId, at: now,
      }));
      const entitlements: Entitlement[] = items.map((item) => ({
        id: nextId("ent"), userId, area: item.area, itemId: item.itemId,
        sourceOrderId: orderId, at: now,
      }));
      for (const ent of entitlements) {
        await tx.insert(wave1Entitlements).values({
          id: ent.id, userId: ent.userId, area: ent.area, itemId: ent.itemId,
          sourceOrderId: ent.sourceOrderId, createdAt: new Date(ent.at),
        });
      }
      const [last] = await tx.select().from(wave1Receipts)
        .orderBy(desc(wave1Receipts.createdAt), desc(wave1Receipts.id)).limit(1);
      const prevHash = last?.hash ?? "genesis";
      const payload = JSON.stringify({ orderId, totalCredits, feeCredits, charityCredits });
      await tx.insert(wave1Receipts).values({
        id: nextId("rcpt"), area: "shop", payload, prevHash,
        hash: receiptHash(prevHash, payload), createdAt: new Date(now),
      });
      return {
        orderId, totalCredits, feeCredits, charityCredits, entitlements,
        balanceAfter: balance - totalCredits,
      };
    });
  }

  async entitlementsFor(userId: string): Promise<Entitlement[]> {
    const rows = await this.db.select().from(wave1Entitlements)
      .where(eq(wave1Entitlements.userId, userId))
      .orderBy(asc(wave1Entitlements.createdAt), asc(wave1Entitlements.id));
    return rows.map((e) => ({
      id: e.id, userId: e.userId, area: e.area, itemId: e.itemId,
      sourceOrderId: e.sourceOrderId, at: e.createdAt.getTime(),
    }));
  }

  async createGrant(grant: AgentGrant): Promise<AgentGrant> {
    assertPersistenceSafeText(grant.scope, "scope");
    assertSimulatedCredits(grant.capCredits, "capCredits");
    if (grant.expiresAt <= Date.now()) throw new Error("grant must expire in the future");
    await this.db.insert(wave1AgentGrants).values({
      id: grant.id, userId: grant.userId, agentId: grant.agentId, scope: grant.scope,
      capCredits: grant.capCredits, spentCredits: 0, expiresAt: new Date(grant.expiresAt),
    });
    return { ...grant, spentCredits: 0 };
  }

  async spendGrant(grantId: string, amountCredits: number, now = Date.now()): Promise<AgentGrant> {
    assertSimulatedCredits(amountCredits);
    // Conditional update: cap/revocation/expiry enforced atomically, so
    // concurrent spends cannot overshoot the cap.
    const updateResult = await this.db.update(wave1AgentGrants)
      .set({ spentCredits: sql`${wave1AgentGrants.spentCredits} + ${amountCredits}` })
      .where(and(
        eq(wave1AgentGrants.id, grantId),
        sql`${wave1AgentGrants.revokedAt} IS NULL`,
        sql`${wave1AgentGrants.expiresAt} >= ${new Date(now)}`,
        sql`${wave1AgentGrants.spentCredits} + ${amountCredits} <= ${wave1AgentGrants.capCredits}`,
      ));
    const [row] = await this.db.select().from(wave1AgentGrants)
      .where(eq(wave1AgentGrants.id, grantId)).limit(1);
    if (!row) throw new Error("grant not found");
    const grant: AgentGrant = {
      id: row.id, userId: row.userId, agentId: row.agentId, scope: row.scope,
      capCredits: row.capCredits, spentCredits: row.spentCredits,
      expiresAt: row.expiresAt.getTime(),
      ...(row.revokedAt ? { revokedAt: row.revokedAt.getTime() } : {}),
    };
    if (grant.revokedAt) throw new Error("grant revoked");
    if (now > grant.expiresAt) throw new Error("grant expired");
    const affected = (updateResult as unknown as [{ affectedRows?: number }])[0]?.affectedRows ?? 0;
    if (affected === 0) throw new Error("grant cap exceeded; human approval required");
    return grant;
  }

  async revokeGrant(grantId: string, now = Date.now()): Promise<void> {
    await this.db.update(wave1AgentGrants)
      .set({ revokedAt: new Date(now) })
      .where(eq(wave1AgentGrants.id, grantId));
  }

  async appendReceipt(area: Wave1Area, payload: string): Promise<Receipt> {
    assertPersistenceSafeText(payload, "payload");
    const [last] = await this.db.select().from(wave1Receipts)
      .orderBy(desc(wave1Receipts.createdAt), desc(wave1Receipts.id)).limit(1);
    const prevHash = last?.hash ?? "genesis";
    const receipt: Receipt = {
      id: nextId("rcpt"), area, payload, prevHash,
      hash: receiptHash(prevHash, payload), at: Date.now(),
    };
    await this.db.insert(wave1Receipts).values({
      id: receipt.id, area, payload, prevHash, hash: receipt.hash,
      createdAt: new Date(receipt.at),
    });
    return receipt;
  }

  async receipts(): Promise<Receipt[]> {
    const rows = await this.db.select().from(wave1Receipts)
      .orderBy(asc(wave1Receipts.createdAt), asc(wave1Receipts.id));
    return rows.map((r) => ({
      id: r.id, area: r.area, hash: r.hash, prevHash: r.prevHash,
      payload: r.payload, at: r.createdAt.getTime(),
    }));
  }

  async notify(n: PersistedNotification): Promise<PersistedNotification> {
    const stored = { ...n, delivered: n.quietHoursRespected ? n.delivered : false };
    await this.db.insert(wave1Notifications).values({
      id: stored.id, userId: stored.userId, area: stored.area, kind: stored.kind,
      quietHoursRespected: stored.quietHoursRespected, delivered: stored.delivered,
      createdAt: new Date(stored.at),
    });
    return stored;
  }

  async notificationsFor(userId: string): Promise<PersistedNotification[]> {
    const rows = await this.db.select().from(wave1Notifications)
      .where(eq(wave1Notifications.userId, userId))
      .orderBy(asc(wave1Notifications.createdAt), asc(wave1Notifications.id));
    return rows.map((r) => ({
      id: r.id, userId: r.userId, area: r.area, kind: r.kind,
      quietHoursRespected: r.quietHoursRespected, delivered: r.delivered,
      at: r.createdAt.getTime(),
    }));
  }

  async saveSnapshot(s: StateSnapshot): Promise<void> {
    assertPersistenceSafeText(s.namespace, "namespace");
    const payload: unknown = JSON.parse(s.payloadJson); // fail closed on corrupt state
    const [prior] = await this.db.select().from(wave1StateSnapshots)
      .where(and(eq(wave1StateSnapshots.userId, s.userId), eq(wave1StateSnapshots.namespace, s.namespace)))
      .limit(1);
    if (prior && s.version < prior.version) throw new Error("stale snapshot version");
    await this.db.insert(wave1StateSnapshots)
      .values({ userId: s.userId, namespace: s.namespace, version: s.version, payload })
      .onDuplicateKeyUpdate({ set: { version: s.version, payload } });
  }

  async loadSnapshot(userId: string, namespace: string): Promise<StateSnapshot | null> {
    const [row] = await this.db.select().from(wave1StateSnapshots)
      .where(and(eq(wave1StateSnapshots.userId, userId), eq(wave1StateSnapshots.namespace, namespace)))
      .limit(1);
    if (!row) return null;
    return {
      userId: row.userId, namespace: row.namespace, version: row.version,
      payloadJson: JSON.stringify(row.payload), updatedAt: row.updatedAt.getTime(),
    };
  }
}
