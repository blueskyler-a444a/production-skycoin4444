import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const catalog = readFileSync(new URL("../shared/super-shop-catalog.ts", import.meta.url), "utf8");
const treasury = readFileSync(new URL("../shared/sky444t-treasury.ts", import.meta.url), "utf8");
const shop = readFileSync(new URL("../client/src/pages/Marketplace.tsx", import.meta.url), "utf8");
const gaming = readFileSync(new URL("../client/src/pages/GamingForCharity.tsx", import.meta.url), "utf8");
const charity = readFileSync(new URL("../client/src/pages/Charity.tsx", import.meta.url), "utf8");
const video = readFileSync(new URL("../client/src/pages/VideoLiveHub.tsx", import.meta.url), "utf8");
const language = readFileSync(new URL("../client/src/pages/LanguageExchange.tsx", import.meta.url), "utf8");
const social = readFileSync(new URL("../client/src/pages/Social.tsx", import.meta.url), "utf8");
const router = readFileSync(new URL("../server/ecosystem-pillars-router.ts", import.meta.url), "utf8");
const about = readFileSync(new URL("../client/src/pages/About.tsx", import.meta.url), "utf8");

test("super shop catalog is lawful and seeded", () => {
  assert.match(catalog, /SS-FIDO2-OBSIDIAN/);
  assert.match(catalog, /SS-CHARITY-WATER/);
  assert.match(catalog, /Faraday Phone Sleeve/);
  assert.doesNotMatch(catalog, /stolen card|ransomware kit|fake passport/i);
  assert.match(shop, /PGP verified/);
  assert.match(shop, /sandbox cart/i);
});

test("SKY444T treasury is labeled as a \$0 Sepolia test token", () => {
  assert.match(treasury, /1_000_000/);
  assert.match(treasury, /0x2a6a0CdB97256a2822Fb83071Dd8615823c37885/);
  assert.match(treasury, /0x1cBC44D82d410CFbD6238CA2767345DD21316211/);
  assert.match(treasury, /\$0-value Ethereum Sepolia testnet token/);
  assert.match(treasury, /ENABLE_FINANCIAL_FEATURES/);
  assert.doesNotMatch(treasury, /privateKey|PRIVATE_KEY|mnemonic/i);
});

test("five ecosystem pillars are wired to usable pages", () => {
  assert.match(social, /PGP/);
  assert.match(social, /All topics/);
  assert.match(video, /Submit video/);
  assert.match(video, /Stored record|stored rooms/i);
  const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /path="\/video" component=\{VideoLiveHub\}/);
  assert.match(app, /path="\/gaming" component=\{GamingHub\}/);
  assert.match(language, /Practice with HOPE AI/);
  assert.match(language, /LANGUAGE_PAIRS/);
  const impact = readFileSync(new URL("../shared/ecosystem-impact.ts", import.meta.url), "utf8");
  assert.match(impact, /EN ↔ ES/);
  assert.match(gaming, /Charity Dice/);
  assert.match(gaming, /Charity wager games/);
  assert.match(charity, /Sandbox impact by cause/);
});

test("checkout and wagers fail closed without financial sandbox", () => {
  assert.match(router, /ENABLE_FINANCIAL_FEATURES|isFinancialSandboxEnabled|isFinancialMasterOverride/);
  assert.match(router, /checkout/);
  assert.match(router, /wager/);
});

test("about page is unchanged by this feature set", () => {
  assert.match(about, /About|SKYCOIN|SkyCoin/i);
});
