import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ddl = await readFile(new URL("../drizzle/manual/0058_rewards_simulation_ledger.sql", import.meta.url), "utf8");
const contract = await readFile(new URL("../server/rewards/REWARDS_MYSQL_STORAGE_CONTRACT.md", import.meta.url), "utf8");
const prototype = await readFile(new URL("../server/rewards/rewards-simulation.ts", import.meta.url), "utf8");

test("rewards DDL defines only off-chain simulation tables", () => {
  for (const table of [
    "rewards_simulation_events",
    "rewards_simulation_daily_usage",
    "rewards_simulation_reviews",
  ]) {
    assert.ok(
      ddl.includes("CREATE TABLE IF NOT EXISTS `" + table + "`"),
      `missing simulation table: ${table}`,
    );
  }
  assert.doesNotMatch(ddl, /wallet|token_transfer|payout|payment_intent|private_key/i);
});

test("event schema enforces idempotency and one reversal per original", () => {
  assert.ok(ddl.includes("UNIQUE (`idempotency_key`)"));
  assert.ok(ddl.includes("UNIQUE (`reverses_event_id`)"));
  assert.ok(ddl.includes("FOREIGN KEY (`reverses_event_id`) REFERENCES `rewards_simulation_events`"));
  assert.ok(ddl.includes("CHECK (`status` IN ('pending', 'approved', 'rejected', 'reversed'))"));
});

test("daily usage primary key serializes each account, activity, and UTC day", () => {
  assert.ok(ddl.includes("PRIMARY KEY (`account_ref`, `activity_code`, `utc_day`)"));
  assert.ok(ddl.includes("CHECK (`event_count` >= 0)"));
});

test("review decisions are auditable and constrained", () => {
  assert.ok(ddl.includes("FOREIGN KEY (`event_id`) REFERENCES `rewards_simulation_events`"));
  assert.ok(ddl.includes("CHECK (`decision` IN ('approve', 'reject', 'reverse'))"));
  assert.match(contract, /append-only reviewer decisions/i);
  assert.match(contract, /authenticated admin authorization/i);
});

test("storage contract requires transaction locks and race testing", () => {
  assert.match(contract, /FOR UPDATE/);
  assert.match(contract, /same transaction/i);
  assert.match(contract, /concurrent connections/i);
  assert.match(contract, /cap-boundary races/i);
  assert.match(contract, /double-reversal races/i);
});

test("prototype remains explicitly isolated from production persistence", () => {
  assert.match(prototype, /In-memory, test-only/);
  assert.match(prototype, /NOT wired to HTTP routes or production persistence/);
});
