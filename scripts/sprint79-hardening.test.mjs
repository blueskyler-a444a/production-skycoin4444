import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 79 wires hangouts, SkyReels, jukebox, and VIP clubs", () => {
  const app = read("client/src/App.tsx");
  assert.match(app, /path="\/hangouts"/);
  assert.match(app, /path="\/hangouts\/:roomId"/);
  assert.match(app, /path="\/reels"/);
  assert.match(app, /VoiceControlBar/);
  assert.match(read("client/src/pages/Hangouts.tsx"), /HANGOUT_CATEGORIES/);
  assert.match(read("shared/hangouts.ts"), /Litty Lounge 21\+/);
  assert.match(read("client/src/pages/Hangouts.tsx"), /Raise hand/);
  assert.match(read("client/src/pages/Hangouts.tsx"), /Join as listener/);
  assert.match(read("client/src/pages/Reels.tsx"), /Tip Explosion|tip-explosion/);
  assert.match(read("client/src/pages/Reels.tsx"), /ArrowDown/);
  assert.match(read("client/src/components/JukeboxPanel.tsx"), /Tip \{JUKEBOX_QUEUE_TIP\} to Queue|Tip to Queue|to Queue/);
  assert.match(read("client/src/components/VipClubCard.tsx"), /joinVipClub/);
  assert.match(read("server/routers.ts"), /hangouts: hangoutsRouter/);
  assert.match(read("server/routers.ts"), /creators: creatorsVipRouter/);
  assert.match(read("client/src/components/LittyLounge.tsx"), /\/hangouts/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
});

test("Sprint 79 migration 0031 follows 0030 and stays MySQL-compatible", () => {
  const sql = read("drizzle/0031_sprint79_hangouts_reels_jukebox_vip.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0031_sprint79_hangouts_reels_jukebox_vip"), true);
  assert.ok(tags.indexOf("0030_sprint81_arcade_messaging2_skyschool_viral") < tags.indexOf("0031_sprint79_hangouts_reels_jukebox_vip"));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `hangout_rooms`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `sky_reels`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `jukebox_queue_items`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `creator_vip_clubs`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.equal(existsSync(new URL("../drizzle/0031_sprint79_hangouts_reels_jukebox_vip.sql", import.meta.url)), true);
});
