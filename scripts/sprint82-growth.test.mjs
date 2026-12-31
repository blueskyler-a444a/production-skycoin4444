import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 82 registers squads, chests, bounties, and the impact map", () => {
  const app = read("client/src/App.tsx");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.match(app, /path="\/squads" component=\{Squads\}/);
  assert.match(app, /path="\/chests\/:code" component=\{ChestClaim\}/);
  assert.match(app, /path="\/chests" component=\{Chests\}/);
  assert.match(app, /path="\/bounties" component=\{Bounties\}/);
  assert.match(app, /path="\/impact-map" component=\{ImpactMap\}/);
  assert.match(read("client/src/pages/Squads.tsx"), /Turf War/);
  assert.match(read("client/src/pages/Squads.tsx"), /Squad Crown/);
  assert.match(read("client/src/pages/Chests.tsx"), /Generate co-op chest link/);
  assert.match(read("client/src/pages/ChestClaim.tsx"), /Tap and claim/);
  assert.match(read("client/src/pages/Bounties.tsx"), /85 \/ 10 \/ 5/);
  assert.match(read("client/src/pages/ImpactMap.tsx"), /Verify Receipt/);
  assert.match(read("client/src/pages/ImpactMap.tsx"), /Share Impact/);
  assert.match(read("shared/sprint82.ts"), /Youth & Education/);
  assert.match(read("shared/sprint82.ts"), /Mistake Jar Redemption/);
  assert.match(read("server/sprint82-router.ts"), /squadsRouter/);
  assert.match(read("server/routers.ts"), /impactMap: impactMapRouter/);
  assert.match(read("client/src/lib/navRegistry.ts"), /impact map/);
  assert.match(read("client/src/lib/navRegistry.ts"), /path: "\/squads"/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0033_sprint82_squads_chests_bounties_impact_map"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0034_referrals_notifications_zaps"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0035_sprint83_flash_drops_hope_modes_studio"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0036_sprint89_guest_play_blackjack"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0037_sprint90_email_login"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0038_sprint86_comeback_seasons_digest"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0049_sprint99_family_easter_eggs"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0048_sprint98_charity_full_circle"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0044_sprint94_super_shop_checkout"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0046_sprint96_community_voting"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0047_sprint97_trump_doge_hub"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0052_image_upload_fallback"), true);
  assert.equal(journal.entries.at(-1).tag, "0058_sky_school_quiz_submission_idempotency");
  assert.equal(existsSync(new URL("../drizzle/0033_sprint82_squads_chests_bounties_impact_map.sql", import.meta.url)), true);
});

test("Sprint 82 keeps About portraits, OAuth 410, fail-closed env defaults, and honest SKY444T copy", () => {
  assert.match(read("client/src/pages/About.tsx"), /LOCAL_MEDIA\.founderPortrait/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read(".env.example"), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read("shared/sprint82.ts"), /\$0\.44/);
  assert.match(read("shared/sprint82.ts"), /\$0/);
  assert.doesNotMatch(read("client/src/pages/ImpactMap.tsx"), /\$128,000|Total Raised/);
});
