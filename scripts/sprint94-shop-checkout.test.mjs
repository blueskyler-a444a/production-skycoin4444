import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 94 wires persistent cart, checkout, orders, and test-mode Stripe", () => {
  const app = read("client/src/App.tsx");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.match(app, /path="\/shop\/checkout" component=\{ShopCheckout\}/);
  assert.match(app, /path="\/shop\/product\/:sku" component=\{ShopProduct\}/);
  assert.match(app, /path="\/orders\/:id" component=\{ShopOrderDetail\}/);
  assert.match(app, /path="\/orders" component=\{ShopOrders\}/);
  assert.match(read("client/src/lib/shopCart.ts"), /localStorage/);
  assert.match(read("shared/shop-checkout.ts"), /mergeShopCarts/);
  assert.match(read("server/shop-checkout-store.ts"), /sendAuthEmail/);
  assert.match(read("server/_core/index.ts"), /stripeWebhookAlreadyProcessed/);
  assert.match(read("server/_core/index.ts"), /sk_live_/);
  assert.match(read("client/src/pages/ShopProduct.tsx"), /loading="lazy"/);
  assert.match(read("client/src/pages/ShopProduct.tsx"), /https:\/\/schema\.org\/OutOfStock/);
  assert.match(read("client/src/pages/ShopProduct.tsx"), /Out of stock/);
  assert.match(read("client/src/pages/ShopCheckout.tsx"), /Tax estimate|taxLabel/);
  assert.match(read("client/src/pages/ShopCheckout.tsx"), /Totals could not load/);
  assert.match(read("client/src/pages/ShopCheckout.tsx"), /Payment configuration could not load/);
  assert.match(read("client/src/components/ShopCartDrawer.tsx"), /Cart totals could not load/);
  assert.match(read("client/src/components/ShopStorefront.tsx"), /No products match this search and filter/);
  assert.match(read("client/src/pages/ShopOrders.tsx"), /Checking order status/);
  assert.match(read("client/src/pages/ShopOrderDetail.tsx"), /The request could not be submitted/);
  assert.match(read("client/src/pages/Admin.tsx"), /ordered from supplier/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0044_sprint94_super_shop_checkout"), true);
  assert.equal(existsSync(new URL("../drizzle/0044_sprint94_super_shop_checkout.sql", import.meta.url)), true);
  assert.doesNotMatch(read("drizzle/0044_sprint94_super_shop_checkout.sql"), /ADD COLUMN IF NOT EXISTS/);
  assert.match(read("shared/sky444t-treasury.ts"), /not an investment/);
});
