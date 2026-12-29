import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 103 keeps founder photos and about copy, and wires ecosystem hubs", () => {
  const about = read("client/src/pages/About.tsx");
  const home = read("client/src/pages/Home.tsx");
  const nav = read("client/src/lib/navRegistry.ts");
  const footer = read("client/src/components/TrustFooterBadge.tsx");
  const crypto = read("client/src/pages/Crypto.tsx");
  const privacy = read("client/src/pages/Privacy.tsx");
  const terms = read("client/src/pages/Terms.tsx");
  const twoFa = read("client/src/pages/TwoFactorSetup.tsx");
  const finance = read("client/src/pages/AdminFinance.tsx");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));

  assert.match(about, /LOCAL_MEDIA\.founderPortrait/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(home, /LOCAL_MEDIA\.founderPortrait/);
  assert.match(home, /Sign Up/);
  assert.match(home, /Explore/);
  assert.match(home, /EcosystemDiagram/);
  assert.match(nav, /hubNavItems/);
  assert.match(footer, /\/privacy/);
  assert.match(footer, /\/terms/);
  assert.match(crypto, /does not operate an exchange/);
  assert.match(crypto, /CoinMarketCap\/CoinGecko/);
  assert.match(privacy, /Privacy policy/);
  assert.match(terms, /Terms of use/);
  assert.match(twoFa, /private keys stay in the browser/);
  assert.match(finance, /COMMISSION_DISCLAIMER/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0054_sprint103_ecosystem"), true);
  assert.ok(journal.entries.find((entry) => entry.tag === "0054_sprint103_ecosystem").when > 1798225200000);
});
