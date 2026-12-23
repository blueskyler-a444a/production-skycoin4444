import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 75 wires guest sandbox, PWA, push, and starter quests", () => {
  assert.match(read("client/src/pages/GamingHub.tsx"), /GuestSandboxPanel/);
  assert.match(read("client/src/pages/SignUp.tsx"), /claimGuestBonus/);
  assert.match(read("client/src/pages/SignUp.tsx"), /No signup bonus, earnings, premium access, or user-count claims are implied/);
  assert.match(read("client/public/manifest.webmanifest"), /"name": "Skycoin4444"/);
  assert.match(read("client/public/manifest.webmanifest"), /"short_name": "Sky4444"/);
  assert.match(read("client/public/sw.js"), /notificationclick/);
  assert.match(read("client/src/components/InstallAppPrompt.tsx"), /beforeinstallprompt/);
  assert.match(read("client/src/components/InstallAppPrompt.tsx"), /Add to Home Screen/);
  assert.match(read("client/src/components/StarterQuestWidget.tsx"), /claimStarterStep/);
  assert.match(read("server/routers.ts"), /guest: guestSandboxRouter/);
  assert.match(read("server/routers.ts"), /quests: starterQuestsRouter/);
  assert.match(read("server/routers.ts"), /registerPushSubscription/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});

test("Sprint 75 migration 0025 follows 0024 and stays MySQL-compatible", () => {
  const sql = read("drizzle/0025_sprint75_pwa_push_starter_quests.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0025_sprint75_pwa_push_starter_quests"), true);
  assert.ok(tags.indexOf("0024_universal_tips_dating_calling") < tags.indexOf("0025_sprint75_pwa_push_starter_quests"));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `push_subscriptions`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `starter_quest_progress`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.equal(existsSync(new URL("../client/public/icons/icon-192.png", import.meta.url)), true);
});
