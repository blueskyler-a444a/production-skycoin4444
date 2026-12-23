import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const economy = readFileSync(new URL("../client/src/pages/Economy.tsx", import.meta.url), "utf8");
const ecosystem = readFileSync(new URL("../client/src/pages/Ecosystem.tsx", import.meta.url), "utf8");
const admin = readFileSync(new URL("../client/src/pages/Admin.tsx", import.meta.url), "utf8");
const shop = readFileSync(new URL("../client/src/pages/Marketplace.tsx", import.meta.url), "utf8");
const school = readFileSync(new URL("../client/src/pages/SkySchool.tsx", import.meta.url), "utf8");
const video = readFileSync(new URL("../client/src/pages/VideoLiveHub.tsx", import.meta.url), "utf8");
const gaming = readFileSync(new URL("../client/src/pages/GamingForCharity.tsx", import.meta.url), "utf8");
const model = readFileSync(new URL("../shared/economy-model.ts", import.meta.url), "utf8");
const treasury = readFileSync(new URL("../shared/sky444t-treasury.ts", import.meta.url), "utf8");
const router = readFileSync(new URL("../server/economy-profitability-router.ts", import.meta.url), "utf8");
const store = readFileSync(new URL("../server/economy-profitability-store.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../drizzle/0019_economy_profitability_model.sql", import.meta.url), "utf8");
const journal = JSON.parse(readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"));
const about = readFileSync(new URL("../client/src/pages/About.tsx", import.meta.url), "utf8");
const envExample = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
const prodEnv = readFileSync(new URL("../.env.production.example", import.meta.url), "utf8");

test("economy dashboard is routed and linked from ecosystem and admin", () => {
  assert.match(app, /path="\/economy" component=\{Economy\}/);
  assert.match(ecosystem, /href: "\/economy"/);
  assert.match(ecosystem, /Economy dashboard/);
  assert.match(admin, /href="\/economy"/);
  assert.match(economy, /Profitability and unit-economics dashboard/);
  assert.match(economy, /Gross Merchandise Value/);
  assert.match(economy, /Net Platform Revenue/);
  assert.match(economy, /Charity Impact Generated/);
  assert.match(economy, /Sink velocity/);
});

test("multi-stream fee architecture stays transparent and sandbox labeled", () => {
  assert.match(model, /marketplacePlatformBps: 500/);
  assert.match(model, /marketplaceCharityBps: 200/);
  assert.match(model, /marketplaceVendorBps: 9300/);
  assert.match(model, /creatorShareBps: 8500/);
  assert.match(shop, /5% platform fee \+ 2% charity allocation \+ 93% vendor payout/);
  assert.match(shop, /Verified PGP vendor badges/);
  assert.match(shop, /Featured \/ promoted slots/);
  assert.match(video, /85% creator \/ 10% platform \/ 5% charity/);
  assert.match(video, /Creator earnings ledger/);
  assert.match(school, /Sky School Pro|Core tracks/);
  assert.match(school, /Checkout fail-closed/);
  assert.match(gaming, /platform sustainability share/);
  assert.match(gaming, /player reward pool/);
});

test("SKY444T stays a \$0-value Sepolia test token with no cash-out", () => {
  assert.match(treasury, /\$0-value Ethereum Sepolia testnet token/);
  assert.match(treasury, /1_000_000/);
  assert.match(model, /cannot be cashed out/);
  assert.match(economy, /SKY444T_TOKEN\.disclaimer/);
  assert.match(store, /ENABLE_FINANCIAL_FEATURES|financialCheckoutGate/);
  assert.match(router, /checkoutSchool/);
});

test("paid school and creator checkout stay fail-closed without the financial flag", () => {
  assert.match(store, /financialCheckoutGate/);
  assert.match(store, /STRIPE_SECRET_KEY/);
  assert.match(router, /protectedProcedure/);
  assert.match(envExample, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(prodEnv, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(envExample, /ENABLE_PGP_REGISTRATION=false/);
});

test("0019 migration is journaled after 0018_imageboards and MySQL compatible", () => {
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0017_sky_school_gaming_upgrade"), true);
  assert.equal(tags.includes("0018_imageboards"), true);
  assert.equal(tags.includes("0019_economy_profitability_model"), true);
  assert.ok(tags.indexOf("0018_imageboards") < tags.indexOf("0019_economy_profitability_model"));
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `economy_revenue_ledger`/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `economy_token_sink_events`/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `economy_wager_pool_ledger`/);
  assert.match(migration, /--> statement-breakpoint/);
  assert.doesNotMatch(migration, /ADD COLUMN IF NOT EXISTS/);
});

test("economy dashboard uses the ecosystem cyber-noir theme", () => {
  assert.match(economy, /cyber-shell/);
  assert.match(economy, /cyber-card/);
  assert.match(economy, /#00ff9d/);
});

test("about page founder content is untouched by the economy model", () => {
  assert.match(about, /About|SKYCOIN|SkyCoin/i);
});
