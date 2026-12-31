import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 108 makes paper-order previews transparent about quote provenance and freshness", () => {
  const page = read("client/src/pages/TradeRoom.tsx");
  assert.match(page, /data-testid="trade-room-order-preview"/);
  assert.match(page, /Source: not reported/);
  assert.match(page, /Board checked: \{boardCheckedAt\}/);
  assert.match(page, /Estimated notional:/);
  assert.match(page, /orderBlockReason/);
  assert.match(page, /Market snapshot failed to load/);
  assert.match(page, /uses modeled data/);
  assert.match(page, /fresh provider quote is not available/i);
  assert.match(page, /data-testid="trade-room-order-block-reason"/);
  assert.match(page, /!Number\.isFinite\(previewQty\) \|\| previewQty <= 0/);
  assert.match(page, /not an execution price/);
  assert.match(page, /Paper trading only/);
});

test("Sprint 108 preserves the server-side simulated trading boundary", () => {
  const page = read("client/src/pages/TradeRoom.tsx");
  assert.match(page, /trpc\.tradeRoom\.order\.useMutation/);
  assert.match(page, /disabled=\{!token \|\| !quoteReady/);
  assert.match(read("shared/trade-room.ts"), /Paper trading/);
});
