import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 80 wires speed dating, wishlists, tip goals, and Easter eggs", () => {
  assert.match(read("client/src/pages/DatingHome.tsx"), /SpeedDatingRoulette/);
  assert.match(read("client/src/pages/DatingHome.tsx"), /Speed-Dating Roulette/);
  assert.match(read("client/src/components/SpeedDatingRoulette.tsx"), /Extend \+3 min/);
  assert.match(read("client/src/components/WishlistPanel.tsx"), /Spoil from Shop/);
  assert.match(read("client/src/pages/Marketplace.tsx"), /Add to wishlist/);
  assert.match(read("client/src/pages/Profile.tsx"), /WishlistPanel/);
  assert.match(read("client/src/pages/VideoLiveHub.tsx"), /TipGoalBar/);
  assert.match(read("client/src/components/EasterEggModal.tsx"), /Built for My Kids/);
  assert.match(read("client/src/components/AdminSprint80Panels.tsx"), /Easter Eggs customizer/);
  assert.match(read("server/routers.ts"), /speedDating: speedDatingRouter/);
  assert.match(read("server/routers.ts"), /easterEggs: easterEggsRouter/);
  assert.match(read("client/src/lib/voiceCommandParser.ts"), /for my kids/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});

test("Sprint 80 migration 0031 follows 0030 and stays MySQL-compatible", () => {
  const sql = read("drizzle/0031_sprint80_speed_dating_wishlists_tip_goals_easter_eggs.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0031_sprint80_speed_dating_wishlists_tip_goals_easter_eggs"), true);
  assert.ok(tags.indexOf("0030_sprint81_arcade_messaging2_skyschool_viral") < tags.indexOf("0031_sprint80_speed_dating_wishlists_tip_goals_easter_eggs"));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `speed_dating_rounds`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `shop_wishlist_items`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `live_tip_goals`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `easter_egg_config`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.equal(existsSync(new URL("../client/src/components/EasterEggModal.tsx", import.meta.url)), true);
});
