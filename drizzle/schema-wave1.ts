/**
 * Wave 1 persistence schema (MySQL / Drizzle), following schema.ts patterns.
 * Simulated credits only. Additive tables; no existing table is altered.
 * The migration SQL lives in drizzle/manual/0058_wave1_persistence.sql
 * and is deliberately NOT journaled or registered in drizzle.config.ts:
 * auto-applying it broke CI migrate in PR #273. Apply and verify it by
 * hand in staging first (docs/STAGING_WAVE1_PERSISTENCE.md); never run
 * against production without Skyler's explicit approval and a verified
 * backup/restore drill.
 */
import {
  bigint, boolean, index, int, json, mysqlEnum, mysqlTable, text,
  timestamp, uniqueIndex, varchar,
} from "drizzle-orm/mysql-core";

const areas = ["shop", "identity", "hope", "community", "skychat", "skyschool", "agents", "charity"] as const;

export const wave1Ledger = mysqlTable("wave1_ledger", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 64 }).notNull(),
  area: mysqlEnum("area", areas).notNull(),
  kind: mysqlEnum("kind", ["earn", "spend", "give", "burn", "treasury", "refund", "fee", "charity-match"]).notNull(),
  amountCredits: int("amount_credits").notNull(),
  reason: varchar("reason", { length: 255 }).notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  orderId: varchar("order_id", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("wave1_ledger_idempotency_uq").on(t.idempotencyKey),
  index("wave1_ledger_user_idx").on(t.userId, t.createdAt),
  index("wave1_ledger_order_idx").on(t.orderId),
]);

export const wave1Entitlements = mysqlTable("wave1_entitlements", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 64 }).notNull(),
  area: mysqlEnum("area", areas).notNull(),
  itemId: varchar("item_id", { length: 128 }).notNull(),
  sourceOrderId: varchar("source_order_id", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("wave1_entitlements_user_idx").on(t.userId),
  uniqueIndex("wave1_entitlements_order_item_uq").on(t.sourceOrderId, t.itemId),
]);

export const wave1AgentGrants = mysqlTable("wave1_agent_grants", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 64 }).notNull(),
  agentId: varchar("agent_id", { length: 64 }).notNull(),
  // Safe scopes only by construction: no custody/mainnet/mint/payout value exists.
  scope: mysqlEnum("scope", ["read", "draft", "routine-within-cap"]).notNull(),
  capCredits: int("cap_credits").notNull(),
  spentCredits: int("spent_credits").default(0).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("wave1_agent_grants_user_idx").on(t.userId)]);

export const wave1Receipts = mysqlTable("wave1_receipts", {
  id: varchar("id", { length: 64 }).primaryKey(),
  area: mysqlEnum("area", areas).notNull(),
  hash: varchar("hash", { length: 64 }).notNull(),
  prevHash: varchar("prev_hash", { length: 64 }).notNull(),
  // Exact text, not JSON: receipt hashes are computed over this string,
  // so storage must round-trip it byte-for-byte.
  payload: text("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [uniqueIndex("wave1_receipts_hash_uq").on(t.hash)]);

export const wave1Notifications = mysqlTable("wave1_notifications", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 64 }).notNull(),
  area: mysqlEnum("area", areas).notNull(),
  kind: varchar("kind", { length: 64 }).notNull(),
  quietHoursRespected: boolean("quiet_hours_respected").default(true).notNull(),
  delivered: boolean("delivered").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("wave1_notifications_user_idx").on(t.userId, t.createdAt)]);

/** Paper-trading / agent / shop / Wave 1 progress snapshots, versioned. */
export const wave1StateSnapshots = mysqlTable("wave1_state_snapshots", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  userId: varchar("user_id", { length: 64 }).notNull(),
  namespace: varchar("namespace", { length: 64 }).notNull(),
  version: int("version").notNull(),
  payload: json("payload").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => [uniqueIndex("wave1_snapshots_user_ns_uq").on(t.userId, t.namespace)]);
