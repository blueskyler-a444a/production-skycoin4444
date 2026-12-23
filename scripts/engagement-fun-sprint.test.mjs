import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("engagement HUD, quests, and ranks are wired without touching /about", () => {
  const app = read("client/src/App.tsx");
  const hud = read("client/src/components/EngagementHud.tsx");
  const quests = read("client/src/components/DailyQuestsPanel.tsx");
  const about = read("client/src/pages/About.tsx");
  const shared = read("shared/engagement.ts");
  assert.match(app, /EngagementHud/);
  assert.match(hud, /engagement-hud/);
  assert.match(hud, /Quests/);
  assert.match(hud, /z-\[120\]/);
  assert.match(read("server/_core/trpc.ts"), /"boards.react"/);
  assert.match(quests, /DAILY QUESTS/);
  assert.match(quests, /Sign in to claim/);
  assert.match(shared, /Initiate/);
  assert.match(shared, /Legend/);
  assert.match(shared, /1\.5/);
  assert.match(about, /LOCAL_MEDIA\.founderPortrait/);
  assert.match(about, /Skyler Blue smiling in glasses/);
});

test("gaming, boards, school, and shop expose the fun-sprint upgrades", () => {
  const gaming = read("client/src/pages/GamingForCharity.tsx");
  const hub = read("client/src/pages/GamingHub.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const lesson = read("client/src/pages/SkySchoolLesson.tsx");
  const quiz = read("client/src/pages/SkySchoolQuiz.tsx");
  const shop = read("client/src/pages/Marketplace.tsx");
  const dashboard = read("client/src/pages/Dashboard.tsx");
  assert.match(gaming, /WAGER_PRESET_CHIPS/);
  assert.match(gaming, /MAX/);
  assert.match(gaming, /High-Low/);
  assert.match(gaming, /Community Charity Impact Bar/);
  assert.match(gaming, /muted by default/);
  assert.match(gaming, /Top XP/);
  assert.match(gaming, /Longest Streak/);
  assert.match(gaming, /Biggest Charity Contributors/);
  assert.match(hub, /DailyQuestsPanel/);
  assert.match(boards, /hot/);
  assert.match(boards, /BOARD_REACTIONS/);
  assert.match(boards, /Quoted/);
  assert.match(lesson, /Next Lesson/);
  assert.match(quiz, /Quiz streak/);
  assert.match(shop, /FLASH DROPS/);
  assert.match(shop, /FOUNDER/);
  assert.match(shop, /Cart drawer/);
  assert.match(dashboard, /DailyQuestsPanel/);
});

test("0020 engagement migration is journaled, idempotent, and sandbox honest", () => {
  const sql = read("drizzle/0020_engagement_fun_sprint.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const treasury = read("shared/sky444t-treasury.ts");
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0019_economy_profitability_model"), true);
  assert.equal(tags.includes("0020_engagement_fun_sprint"), true);
  assert.ok(tags.indexOf("0019_economy_profitability_model") < tags.indexOf("0020_engagement_fun_sprint"));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `engagement_profiles`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `engagement_quest_progress`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `imageboard_reactions`/);
  assert.match(sql, /--> statement-breakpoint/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(treasury, /\$0-value Ethereum Sepolia testnet token/);
  assert.match(treasury, /highlow/);
});
