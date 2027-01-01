import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 76 registers ticker, wheel, boss goals, and weekly leaderboards", () => {
  const app = read("client/src/App.tsx");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.match(app, /GlobalActivityTicker/);
  assert.match(app, /path="\/leaderboards" component=\{Leaderboards\}/);
  assert.match(read("client/src/components/GlobalActivityTicker.tsx"), /activity.getLiveTicker/);
  assert.match(read("client/src/components/GlobalActivityTicker.tsx"), /Congratulate \/ Tip \+1/);
  assert.match(read("client/src/components/DailyWheelModal.tsx"), /daily wheel is disabled/);
  assert.match(read("client/src/components/StreakChestTrack.tsx"), /rewards.buyStreakFreeze/);
  assert.match(read("client/src/components/CharityBossGoalCard.tsx"), /charity.getBossGoal/);
  assert.match(read("client/src/pages/Leaderboards.tsx"), /Top Charity Donors/);
  assert.match(read("shared/habit-loops.ts"), /Top Charity Donors/);
  assert.match(read("shared/habit-loops.ts"), /Biggest Spoils & Tippers/);
  assert.match(read("shared/habit-loops.ts"), /Top Charity Gamers/);
  assert.match(read("shared/habit-loops.ts"), /Top Lounge & Board Hosts/);
  assert.doesNotMatch(read("client/src/pages/GamingHub.tsx"), /DailyWheelCard/);
  assert.match(read("client/src/pages/Dashboard.tsx"), /StreakChestTrack/);
  assert.match(read("client/src/pages/Charity.tsx"), /CharityBossGoalCard/);
  assert.match(read("client/src/pages/Home.tsx"), /CharityBossGoalCard/);
  assert.match(read("client/src/pages/Admin.tsx"), /adminSetBossGoal/);
  assert.match(read("server/habit-loops-router.ts"), /getLiveTicker/);
  assert.match(read("server/habit-loops-router.ts"), /spinDailyWheel/);
  assert.match(read("server/routers.ts"), /getBossGoal: charityBossProcedures.getBossGoal/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0028_sprint76_habit_loops_leaderboards"), true);
  assert.equal(existsSync(new URL("../drizzle/0028_sprint76_habit_loops_leaderboards.sql", import.meta.url)), true);
});

test("Sprint 76 keeps About portraits, OAuth 410, and fail-closed env defaults", () => {
  assert.match(read("client/src/pages/About.tsx"), /LOCAL_MEDIA\.founderPortrait/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read(".env.example"), /PGP_REGISTRATION_ENABLED=false/);
});
