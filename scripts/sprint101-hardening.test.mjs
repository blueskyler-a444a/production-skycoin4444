import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 101 wires DHgate import, Originals, downloads, bundles, and admin orders", () => {
  assert.match(read("client/src/App.tsx"), /path="\/shop\/originals"/);
  assert.match(read("client/src/App.tsx"), /path="\/downloads"/);
  assert.match(read("client/src/components/AdminSprint101Panels.tsx"), /Import from DHgate URL/);
  assert.match(read("client/src/pages/Marketplace.tsx"), /ShopStorefront/);
  assert.match(read("client/src/components/AdminOrdersQueue.tsx"), /Orders \/ Fulfillment queue/);
  assert.match(read("server/shop-checkout-store.ts"), /emailFounderNewOrder/);
  assert.match(read("server/dhgate-importer.ts"), /DHGATE_APP_KEY/);
  assert.match(read("shared/brand-blocklist.ts"), /"nike"/);
  assert.match(read("shared/brand-blocklist.ts"), /"coach"/);
  assert.equal(existsSync(new URL("../client/public/originals/SO-DEVOPS-STARTER.svg", import.meta.url)), true);
  assert.equal(existsSync(new URL("../client/public/shop/imported/DS-BAG-BROWN-md.webp", import.meta.url)), false);
  assert.equal(existsSync(new URL("../client/public/shop/placeholder.svg", import.meta.url)), true);
  assert.match(read("client/src/components/ShopProductImage.tsx"), /onError/);
  assert.match(read("client/src/components/AdminSprint101Panels.tsx"), /Re-host image/);
  assert.equal(existsSync(new URL("../client/public/shop/imported/DS-LED-NEON-md.webp", import.meta.url)), true);
});

test("Sprint 101 migration 0051 is last, follows 0044, and seeds imported goods", () => {
  const sql = read("drizzle/0051_sprint101_shop_photos_originals.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  const sprint101 = journal.entries.find((entry) => entry.tag === "0051_sprint101_shop_photos_originals");
  const sprint94 = journal.entries.find((entry) => entry.tag === "0044_sprint94_super_shop_checkout");
  assert.equal(tags.includes("0051_sprint101_shop_photos_originals"), true);
  assert.ok(sprint101.when > sprint94.when);
  assert.equal(sprint101.when, 1798207200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `shop_product_media`/);
  assert.match(sql, /DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-PINK'/);
  assert.match(sql, /DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-UNDERARM'/);
  assert.doesNotMatch(read("shared/dhgate-shop-imports.ts"), /"sku": "DS-BAG-BROWN"/);
  assert.match(read("shared/dhgate-shop-imports.ts"), /UNPUBLISHED_SHOP_SKUS/);
  assert.match(sql, /DS-LED-NEON/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
  assert.equal(existsSync(new URL("../drizzle/0050_sprint101_shop_photos_originals.sql", import.meta.url)), false);
});
