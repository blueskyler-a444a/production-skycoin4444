import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 100 wires living feed pacing, charity blackjack bot, and feed UX", () => {
  assert.match(read("server/services/skyPulseScheduler.ts"), /poisson-cst/);
  assert.match(read("shared/living-feed.ts"), /America\/Chicago/);
  assert.match(read("shared/living-feed.ts"), /withinLivingRateLimit/);
  assert.match(read("server/services/skyPulseEngine.ts"), /lucky-charity-bot|CHARITY_BOT_PERSONA_ID/);
  assert.match(read("server/services/skyPulseEngine.ts"), /isSimilarPost/);
  assert.match(read("client/src/pages/Social.tsx"), /For You/);
  assert.match(read("client/src/pages/Social.tsx"), /new-posts-pill/);
  assert.match(read("client/src/pages/Social.tsx"), /feed-scroll-sentinel/);
  assert.match(read("client/src/pages/CharityBotLive.tsx"), /Provable fairness/);
  assert.match(read("client/src/components/CharityBotCard.tsx"), /community bot/);
  assert.match(read("client/src/pages/Home.tsx"), /HomeCharityBotWidget/);
  assert.match(read("client/src/pages/Admin.tsx"), /charity-bot-pause/);
  assert.match(read("client/src/App.tsx"), /\/live\/charity-bot/);
  assert.match(read(".env.example"), /ENABLE_CHARITY_BOT=false/);
  assert.match(read("shared/charity-bot.ts"), /not a user wager/);
  assert.equal(existsSync(new URL("../client/src/pages/About.tsx", import.meta.url)), true);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});

test("Sprint 100 migration is last and MySQL compatible", () => {
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.equal(journal.entries.some((entry) => entry.tag === "0050_sprint100_living_feed_charity_bot"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0050_sprint100_living_feed_charity_bot").when, 1798198200000);
  assert.ok(journal.entries.findIndex((entry) => entry.tag === "0052_image_upload_fallback") < journal.entries.findIndex((entry) => entry.tag === "0050_sprint100_living_feed_charity_bot"));
  const sql = read("drizzle/0050_sprint100_living_feed_charity_bot.sql");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_bot_credits`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
});
