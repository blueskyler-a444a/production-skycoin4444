import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 101 wires DHgate import, Originals, downloads, and bundles", () => {
  assert.match(read("client/src/App.tsx"), /path="\/shop\/originals"/);
  assert.match(read("client/src/App.tsx"), /path="\/downloads"/);
  assert.match(read("client/src/components/AdminSprint101Panels.tsx"), /Import from DHgate URL/);
  assert.match(read("client/src/pages/Marketplace.tsx"), /OriginalsCatalog/);
  assert.match(read("server/dhgate-importer.ts"), /DHGATE_APP_KEY/);
  assert.match(read("shared/brand-blocklist.ts"), /"nike"/);
  assert.equal(existsSync(new URL("../client/public/originals/SO-DEVOPS-STARTER.svg", import.meta.url)), true);
});

test("Sprint 101 migration 0050 follows 0049 and stays MySQL-compatible", () => {
  const sql = read("drizzle/0050_sprint101_shop_photos_originals.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  const sprint101 = journal.entries.find((entry) => entry.tag === "0050_sprint101_shop_photos_originals");
  const sprint98 = journal.entries.find((entry) => entry.tag === "0048_sprint98_charity_full_circle");
  assert.equal(tags.at(-1), "0050_sprint101_shop_photos_originals");
  assert.ok(sprint101.when > sprint98.when);
  assert.equal(sprint101.when, sprint98.when + 3600000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `shop_product_media`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `originals_entitlements`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});
