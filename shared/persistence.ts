/**
 * Persistence layer for paper / agent / shop / Wave 1 state.
 *
 * Ledger is the source of truth; balances are always derived, never edited.
 * Simulated credits only (testnet). No real money, payments, custody,
 * minting, gambling, pumping, fake engagement, or mainnet — those scopes
 * cannot be represented here and are rejected at the boundary.
 *
 * Implementations:
 *  - InMemoryPersistenceRepository: tests, demo, local dev fallback.
 *  - MySQL/Drizzle schema in drizzle/schema-wave1.ts + reviewed migration
 *    SQL; a Drizzle-backed repository implements this same interface in
 *    staging once Skyler approves hosting. Nothing here touches a
 *    production database.
 */
import type { Wave1Area } from "./wave1-depth";
import { WAVE1_AREAS, validateWave1Action } from "./wave1-depth";

export type LedgerKind = "earn" | "spend" | "give" | "burn" | "treasury" | "refund" | "fee" | "charity-match";

export interface PersistedLedgerEntry {
  id: string;
  userId: string;
  area: Wave1Area;
  kind: LedgerKind;
  /** Integer simulated credits, always > 0. Sign derives from kind. */
  amountCredits: number;
  reason: string;
  /** Idempotency key: replaying the same key is a no-op returning the original. */
  idempotencyKey: string;
  orderId?: string;
  at: number;
}

export interface Entitlement {
  id: string;
  userId: string;
  area: Wave1Area;
  itemId: string;
  sourceOrderId: string;
  at: number;
}

export interface AgentGrant {
  id: string;
  userId: string;
  agentId: string;
  /** Safe scopes only; custody/mainnet/mint/payout are never issuable. */
  scope: "read" | "draft" | "routine-within-cap";
  capCredits: number;
  spentCredits: number;
  expiresAt: number;
  revokedAt?: number;
}

export interface Receipt {
  id: string;
  area: Wave1Area;
  hash: string;
  prevHash: string;
  payload: string;
  at: number;
}

export interface PersistedNotification {
  id: string;
  userId: string;
  area: Wave1Area;
  kind: string;
  quietHoursRespected: boolean;
  delivered: boolean;
  at: number;
}

export interface StateSnapshot {
  userId: string;
  /** paper-trading | agent-runtime | shop-cart | wave1-progress */
  namespace: string;
  version: number;
  payloadJson: string;
  updatedAt: number;
}

export interface CheckoutItem {
  itemId: string;
  area: Wave1Area;
  priceCredits: number;
}

export interface CheckoutResult {
  orderId: string;
  totalCredits: number;
  feeCredits: number;
  charityCredits: number;
  entitlements: Entitlement[];
  balanceAfter: number;
}

export interface PersistenceRepository {
  appendLedger(entry: PersistedLedgerEntry): Promise<PersistedLedgerEntry>;
  ledgerFor(userId: string, area?: Wave1Area): Promise<PersistedLedgerEntry[]>;
  balanceCredits(userId: string): Promise<number>;
  /** Transactional, all-or-nothing: either every item + fee + charity split
   *  + entitlement lands, or nothing changes. */
  checkout(userId: string, items: CheckoutItem[], idempotencyKey: string): Promise<CheckoutResult>;
  entitlementsFor(userId: string): Promise<Entitlement[]>;
  createGrant(grant: AgentGrant): Promise<AgentGrant>;
  spendGrant(grantId: string, amountCredits: number, now?: number): Promise<AgentGrant>;
  revokeGrant(grantId: string, now?: number): Promise<void>;
  appendReceipt(area: Wave1Area, payload: string): Promise<Receipt>;
  receipts(): Promise<Receipt[]>;
  notify(n: PersistedNotification): Promise<PersistedNotification>;
  notificationsFor(userId: string): Promise<PersistedNotification[]>;
  saveSnapshot(s: StateSnapshot): Promise<void>;
  loadSnapshot(userId: string, namespace: string): Promise<StateSnapshot | null>;
}

const CREDIT_KINDS: LedgerKind[] = ["earn", "refund", "charity-match"];
export const CHECKOUT_FEE_PCT = 5;
export const CHECKOUT_CHARITY_PCT = 2;
const FORBIDDEN = /mainnet|custody|mint|payout|gambl|pump|real[- ]?money/i;

function assertSafeText(value: string, field: string): void {
  if (FORBIDDEN.test(value)) throw new Error(`${field} references a gated capability`);
}
function assertCredits(n: number, field = "amountCredits"): void {
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${field} must be a positive integer of simulated credits`);
}

/** Deterministic FNV-1a hash for receipt chaining (integrity, not secrecy). */
export function receiptHash(prevHash: string, payload: string): string {
  let h = 0x811c9dc5;
  const s = `${prevHash}|${payload}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(++seq).toString(36)}`;

export class InMemoryPersistenceRepository implements PersistenceRepository {
  private ledger: PersistedLedgerEntry[] = [];
  private entitlements: Entitlement[] = [];
  private grants = new Map<string, AgentGrant>();
  private receiptChain: Receipt[] = [];
  private notifications: PersistedNotification[] = [];
  private snapshots = new Map<string, StateSnapshot>();
  private orders = new Map<string, CheckoutResult>();

  async appendLedger(entry: PersistedLedgerEntry): Promise<PersistedLedgerEntry> {
    assertCredits(entry.amountCredits);
    if (!entry.reason.trim()) throw new Error("every ledger entry needs a public reason");
    assertSafeText(entry.reason, "reason");
    if (!WAVE1_AREAS.includes(entry.area)) throw new Error(`unknown area: ${entry.area}`);
    const existing = this.ledger.find((e) => e.idempotencyKey === entry.idempotencyKey);
    if (existing) return { ...existing };
    const guard = validateWave1Action({
      area: entry.area, simulatedCredits: true, realMoney: false, gambling: false,
      pumping: false, fakeEngagement: false, mainnet: false, agentDisclosed: true,
    });
    if (guard.length) throw new Error(guard.join("; "));
    this.ledger.push({ ...entry });
    return { ...entry };
  }

  async ledgerFor(userId: string, area?: Wave1Area): Promise<PersistedLedgerEntry[]> {
    return this.ledger.filter((e) => e.userId === userId && (!area || e.area === area)).map((e) => ({ ...e }));
  }

  async balanceCredits(userId: string): Promise<number> {
    return this.ledger
      .filter((e) => e.userId === userId)
      .reduce((sum, e) => sum + (CREDIT_KINDS.includes(e.kind) ? e.amountCredits : -e.amountCredits), 0);
  }

  async checkout(userId: string, items: CheckoutItem[], idempotencyKey: string): Promise<CheckoutResult> {
    const prior = this.orders.get(idempotencyKey);
    if (prior) return structuredClone(prior);
    if (!items.length) throw new Error("cart is empty");
    for (const item of items) {
      assertCredits(item.priceCredits, "priceCredits");
      if (!WAVE1_AREAS.includes(item.area)) throw new Error(`unknown area: ${item.area}`);
      assertSafeText(item.itemId, "itemId");
    }
    const subtotal = items.reduce((s, i) => s + i.priceCredits, 0);
    const feeCredits = Math.floor((subtotal * CHECKOUT_FEE_PCT) / 100);
    const charityCredits = Math.floor((subtotal * CHECKOUT_CHARITY_PCT) / 100);
    const totalCredits = subtotal + feeCredits + charityCredits;
    const balance = await this.balanceCredits(userId);
    if (balance < totalCredits) throw new Error(`insufficient simulated credits: have ${balance}, need ${totalCredits}`);

    // All validation passed before any mutation: all-or-nothing.
    const orderId = nextId("order");
    const now = Date.now();
    for (const item of items) {
      await this.appendLedger({
        id: nextId("led"), userId, area: item.area, kind: "spend",
        amountCredits: item.priceCredits, reason: `checkout ${item.itemId}`,
        idempotencyKey: `${idempotencyKey}:${item.itemId}`, orderId, at: now,
      });
    }
    if (feeCredits > 0) await this.appendLedger({
      id: nextId("led"), userId, area: "shop", kind: "fee", amountCredits: feeCredits,
      reason: "shop fee (simulated)", idempotencyKey: `${idempotencyKey}:fee`, orderId, at: now,
    });
    if (charityCredits > 0) await this.appendLedger({
      id: nextId("led"), userId, area: "charity", kind: "give", amountCredits: charityCredits,
      reason: "checkout charity split (simulated)", idempotencyKey: `${idempotencyKey}:charity`, orderId, at: now,
    });
    const entitlements = items.map((item) => ({
      id: nextId("ent"), userId, area: item.area, itemId: item.itemId, sourceOrderId: orderId, at: now,
    }));
    this.entitlements.push(...entitlements);
    await this.appendReceipt("shop", JSON.stringify({ orderId, totalCredits, feeCredits, charityCredits }));
    const result: CheckoutResult = {
      orderId, totalCredits, feeCredits, charityCredits, entitlements,
      balanceAfter: await this.balanceCredits(userId),
    };
    this.orders.set(idempotencyKey, structuredClone(result));
    return structuredClone(result);
  }

  async entitlementsFor(userId: string): Promise<Entitlement[]> {
    return this.entitlements.filter((e) => e.userId === userId).map((e) => ({ ...e }));
  }

  async createGrant(grant: AgentGrant): Promise<AgentGrant> {
    assertSafeText(grant.scope, "scope");
    assertCredits(grant.capCredits, "capCredits");
    if (grant.expiresAt <= Date.now()) throw new Error("grant must expire in the future");
    const stored = { ...grant, spentCredits: 0 };
    this.grants.set(grant.id, stored);
    return { ...stored };
  }

  async spendGrant(grantId: string, amountCredits: number, now = Date.now()): Promise<AgentGrant> {
    assertCredits(amountCredits);
    const grant = this.grants.get(grantId);
    if (!grant) throw new Error("grant not found");
    if (grant.revokedAt) throw new Error("grant revoked");
    if (now > grant.expiresAt) throw new Error("grant expired");
    if (grant.spentCredits + amountCredits > grant.capCredits) throw new Error("grant cap exceeded; human approval required");
    grant.spentCredits += amountCredits;
    return { ...grant };
  }

  async revokeGrant(grantId: string, now = Date.now()): Promise<void> {
    const grant = this.grants.get(grantId);
    if (grant) grant.revokedAt = now;
  }

  async appendReceipt(area: Wave1Area, payload: string): Promise<Receipt> {
    assertSafeText(payload, "payload");
    const prevHash = this.receiptChain.at(-1)?.hash ?? "genesis";
    const receipt: Receipt = {
      id: nextId("rcpt"), area, payload, prevHash,
      hash: receiptHash(prevHash, payload), at: Date.now(),
    };
    this.receiptChain.push(receipt);
    return { ...receipt };
  }

  async receipts(): Promise<Receipt[]> {
    return this.receiptChain.map((r) => ({ ...r }));
  }

  async notify(n: PersistedNotification): Promise<PersistedNotification> {
    // Quiet hours: undelivered, never silently dropped.
    const stored = { ...n, delivered: n.quietHoursRespected ? n.delivered : false };
    this.notifications.push(stored);
    return { ...stored };
  }

  async notificationsFor(userId: string): Promise<PersistedNotification[]> {
    return this.notifications.filter((n) => n.userId === userId).map((n) => ({ ...n }));
  }

  async saveSnapshot(s: StateSnapshot): Promise<void> {
    assertSafeText(s.namespace, "namespace");
    JSON.parse(s.payloadJson); // fail closed on corrupt state
    const key = `${s.userId}:${s.namespace}`;
    const prior = this.snapshots.get(key);
    if (prior && s.version < prior.version) throw new Error("stale snapshot version");
    this.snapshots.set(key, { ...s });
  }

  async loadSnapshot(userId: string, namespace: string): Promise<StateSnapshot | null> {
    const found = this.snapshots.get(`${userId}:${namespace}`);
    return found ? { ...found } : null;
  }
}

/** Invariants that must hold for any repository state. Empty = healthy. */
export async function persistenceAudit(
  repo: PersistenceRepository,
  userId: string,
): Promise<string[]> {
  const errors: string[] = [];
  const balance = await repo.balanceCredits(userId);
  if (balance < 0) errors.push(`negative balance: ${balance}`);
  const ledger = await repo.ledgerFor(userId);
  const keys = new Set<string>();
  for (const e of ledger) {
    if (keys.has(e.idempotencyKey)) errors.push(`duplicate idempotency key: ${e.idempotencyKey}`);
    keys.add(e.idempotencyKey);
    if (!Number.isInteger(e.amountCredits) || e.amountCredits <= 0)
      errors.push(`non-positive ledger amount: ${e.id}`);
  }
  const receipts = await repo.receipts();
  let prev = "genesis";
  for (const r of receipts) {
    if (r.prevHash !== prev) errors.push(`receipt chain broken at ${r.id}`);
    if (r.hash !== receiptHash(r.prevHash, r.payload)) errors.push(`receipt hash mismatch: ${r.id}`);
    prev = r.hash;
  }
  const orderIds = new Set(ledger.map((e) => e.orderId).filter(Boolean));
  for (const ent of await repo.entitlementsFor(userId)) {
    if (!orderIds.has(ent.sourceOrderId)) errors.push(`entitlement without ledger order: ${ent.id}`);
  }
  return errors;
}

export const PERSISTENCE_TABLES = [
  "wave1_ledger", "wave1_entitlements", "wave1_agent_grants",
  "wave1_receipts", "wave1_notifications", "wave1_state_snapshots",
] as const;
