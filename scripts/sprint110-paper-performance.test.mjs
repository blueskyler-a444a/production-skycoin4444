import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
test("Sprint 110 exposes a clearly simulated performance breakdown", () => {
  const page = read("client/src/pages/TradeRoom.tsx");
  const shared = read("shared/trade-room.ts");
  assert.match(page, /data-testid="trade-room-performance-insights"/);
  assert.match(page, /Gross profit/);
  assert.match(page, /Gross loss/);
  assert.match(page, /Profit factor/);
  assert.match(page, /Average win \/ loss/);
  assert.match(page, /Best \/ worst fill/);
  assert.match(page, /Current streak/);
  assert.match(page, /up to the 80 most recent recorded fills/);
  assert.match(shared, /export function paperPerformanceInsights/);
  assert.match(shared, /profitFactor: grossLoss > 0/);
  assert.match(shared, /currentStreak/);
});
