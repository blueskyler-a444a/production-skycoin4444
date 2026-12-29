import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 86 wires streak vault, weekly seasons, return digest, and guest-safe karma", () => {
  const app = read("client/src/App.tsx");
  const home = read("client/src/pages/Home.tsx");
  const profile = read("client/src/pages/Profile.tsx");
  const boards = read("client/src/pages/Leaderboards.tsx");
  const about = read("client/src/pages/About.tsx");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));

  assert.match(app, /path="\/karma" component=\{Karma\}/);
  assert.match(app, /StreakVaultClaimModal/);
  assert.match(home, /WhileYouWereAwayDigest/);
  assert.match(home, /StreakVaultCard/);
  assert.match(profile, /SeasonTrophyShowcase/);
  assert.match(boards, /Top Tipper · Top Gamer · Top Learner · Top Charity Hero/);
  assert.match(read("server/routers.ts"), /sprint86: sprint86Router/);
  assert.match(read("shared/sprint86.ts"), /comebackMultiplier/);
  assert.match(read("client/src/components/StreakVaultClaimModal.tsx"), /claim-streak-vault/);
  assert.match(read("client/src/components/WhileYouWereAwayDigest.tsx"), /While you were away/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0038_sprint86_comeback_seasons_digest"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0038_sprint86_comeback_seasons_digest")?.when, 1798138800000);
  assert.equal(journal.entries.some((entry) => entry.tag === "0037_sprint90_email_login"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0036_sprint89_guest_play_blackjack"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0049_sprint99_family_easter_eggs"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0048_sprint98_charity_full_circle"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0048_sprint98_charity_full_circle")?.when, 1798182000000);
  assert.equal(journal.entries.some((entry) => entry.tag === "0044_sprint94_super_shop_checkout"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0044_sprint94_super_shop_checkout")?.when, 1798185600000);
  assert.equal(journal.entries.some((entry) => entry.tag === "0046_sprint96_community_voting"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0046_sprint96_community_voting")?.when, 1798189200000);
  assert.equal(journal.entries.some((entry) => entry.tag === "0047_sprint97_trump_doge_hub"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0047_sprint97_trump_doge_hub")?.when, 1798196400000);
  assert.equal(journal.entries.some((entry) => entry.tag === "0052_image_upload_fallback"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0052_image_upload_fallback")?.when, 1798197300000);
  assert.ok(journal.entries.findIndex((entry) => entry.tag === "0038_sprint86_comeback_seasons_digest") < journal.entries.findIndex((entry) => entry.tag === "0040_sprint92_casual_play"));
  assert.equal(journal.entries.at(-1).tag, "0040_sprint92_casual_play");
  assert.equal(journal.entries.at(-1).when, 1798200000000);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(about, /LOCAL_MEDIA\.founderPortrait/);
  assert.doesNotMatch(about, /streak vault|While you were away|Top Charity Hero/);
});
