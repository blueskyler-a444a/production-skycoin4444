import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const router = readFileSync(new URL("../server/dhgate-router.ts", import.meta.url), "utf8");

test("marketplace order endpoint fails closed until supplier and payment integrations are verified", () => {
  const start = router.indexOf("placeOrder:");
  const end = router.indexOf("// Admin: get all orders with earnings summary", start);
  assert.ok(start >= 0 && end > start, "placeOrder mutation must exist");
  const orderMutation = router.slice(start, end);
  assert.match(orderMutation, /protectedProcedure/);
  assert.match(orderMutation, /Checkout is unavailable/);
  assert.doesNotMatch(orderMutation, /insert\(dhgateOrders\)|notifyOwner|dhgate\.com\/product\/search/);
});

test("marketplace order history is restricted to administrators", () => {
  assert.match(router, /getAdminOrders: adminProcedure\.query/);
  assert.doesNotMatch(router, /getAdminOrders: protectedProcedure/);
});

test("44 percent fee constant is explicitly a proposal, not a settlement action", () => {
  assert.match(router, /Proposed split only; no settlement is performed/);
});
