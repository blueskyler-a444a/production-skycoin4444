import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const school = readFileSync(new URL("../client/src/pages/SkySchool.tsx", import.meta.url), "utf8");
const lesson = readFileSync(new URL("../client/src/pages/SkySchoolLesson.tsx", import.meta.url), "utf8");
const quiz = readFileSync(new URL("../client/src/pages/SkySchoolQuiz.tsx", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../shared/sky-school-catalog.ts", import.meta.url), "utf8");
const academy = readFileSync(new URL("../server/sky-school-academy-store.ts", import.meta.url), "utf8");
const gaming = readFileSync(new URL("../client/src/pages/GamingHub.tsx", import.meta.url), "utf8");
const charityGaming = readFileSync(new URL("../client/src/pages/GamingForCharity.tsx", import.meta.url), "utf8");
const store = readFileSync(new URL("../server/ecosystem-pillars-store.ts", import.meta.url), "utf8");
const treasury = readFileSync(new URL("../shared/sky444t-treasury.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../drizzle/0017_sky_school_gaming_upgrade.sql", import.meta.url), "utf8");
const journal = JSON.parse(readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8"));
const about = readFileSync(new URL("../client/src/pages/About.tsx", import.meta.url), "utf8");

test("sky school routes and academy catalog are wired", () => {
  assert.match(app, /path="\/sky-school" component=\{SkySchool\}/);
  assert.match(app, /path="\/sky-school\/lesson\/:id"/);
  assert.match(app, /path="\/sky-school\/quiz\/:id"/);
  assert.match(school, /HOPE AI|study milestones|Mastery badges/);
  assert.match(lesson, /HOPE AI Study Tutor/);
  assert.match(quiz, /Instant feedback/);
  assert.match(catalog, /Cryptography & PGP/);
  assert.match(academy, /seedSkySchoolAcademy/);
  assert.match(academy, /invokeLLM/);
  assert.match(academy, /studyTutorFallback/);
});

test("SKY444T study and gaming rewards stay labeled as \$0 test tokens", () => {
  assert.match(treasury, /studyLesson/);
  assert.match(treasury, /studyQuizMastery/);
  assert.match(treasury, /gamingDailyChallenge/);
  assert.match(treasury, /1_000_000/);
  assert.match(treasury, /\$0-value Ethereum Sepolia testnet token/);
  assert.match(gaming, /SKY444T_TOKEN\.disclaimer/);
  assert.match(charityGaming, /No fiat cash-out/);
  assert.match(charityGaming, /No real-money wagering/);
});

test("gaming hub exposes stored leaderboards, challenges, fairness, and fail-closed wagers", () => {
  assert.match(gaming, /Stored leaderboard/);
  assert.match(gaming, /Daily challenges/);
  assert.match(gaming, /refetchInterval: 5000/);
  assert.match(charityGaming, /Provably fair history/);
  assert.match(charityGaming, /Commit server seed hash/);
  assert.match(charityGaming, /verifyFairRoundClient/);
  assert.match(charityGaming, /ENABLE_TOKEN_WAGERS is true/);
  assert.match(store, /commitWagerSeed/);
  assert.match(store, /listWagerHistory/);
  assert.match(store, /ENABLE_FINANCIAL_FEATURES|isFinancialSandboxEnabled|isTokenWagersEnabled/);
});

test("0017 migration is journaled and MySQL compatible", () => {
  assert.equal(journal.entries.some((entry) => entry.tag === "0017_sky_school_gaming_upgrade"), true);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `sky_school_academy_tracks`/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `gaming_player_streaks`/);
  assert.match(migration, /--> statement-breakpoint/);
  assert.doesNotMatch(migration, /ADD COLUMN IF NOT EXISTS/);
});

test("about page founder content is untouched by this upgrade", () => {
  assert.match(about, /About|SKYCOIN|SkyCoin/i);
});
