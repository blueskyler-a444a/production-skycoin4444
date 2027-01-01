import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 88 wires live home pulse, search catalog, OG tags, and fail-closed health", () => {
  const home = read("client/src/pages/Home.tsx");
  const hero = read("client/src/components/HomeLiveHero.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const palette = read("client/src/components/CommandPalette.tsx");
  const catalog = read("client/src/lib/searchCatalog.ts");
  const html = read("client/index.html");
  const health = read("server/_core/index.ts");
  const about = read("client/src/pages/About.tsx");

  assert.match(home, /HomeLiveHero/);
  assert.match(hero, /platform\.homePulse/);
  assert.match(hero, /pill-living/);
  assert.doesNotMatch(hero, /Blackjack/);
  assert.match(hero, /Daily Wheel/);
  assert.match(hero, /Litty Lounge \(21\+\)/);
  assert.match(hero, /Sandbox/);
  assert.match(nav, /mobile-header-search/);
  assert.match(nav, /CommandPalette/);
  assert.match(palette, /staticSearchCatalog/);
  assert.match(palette, /squads\.list/);
  assert.match(palette, /bounties\.list/);
  assert.match(catalog, /NAV_ITEMS/);
  assert.match(catalog, /SKY_SCHOOL_TRACKS/);
  assert.match(catalog, /SUPER_SHOP_CATEGORIES/);
  assert.match(catalog, /CHARITY_CAUSES/);
  assert.match(html, /og:image/);
  assert.match(html, /twitter:card/);
  assert.match(html, /\/og-image\.png/);
  assert.match(read("client/public/manifest.webmanifest"), /icon-512\.png/);
  assert.equal(existsSync(new URL("../client/public/og-image.png", import.meta.url)), true);
  assert.equal(existsSync(new URL("../client/public/icons/icon-512.png", import.meta.url)), true);
  assert.match(health, /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
  assert.doesNotMatch(health, /pgpRegistrationEnabled: false/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read(".env.example"), /ENABLE_PGP_REGISTRATION=false/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(about, /HomeLiveHero/);
});
