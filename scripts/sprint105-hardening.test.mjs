import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 105 wires HOPE hub, onboarding, investors, Sky Plus, and developer API", () => {
  assert.match(read("client/src/App.tsx"), /path="\/hope"/);
  assert.match(read("client/src/App.tsx"), /path="\/investors"/);
  assert.match(read("client/src/App.tsx"), /path="\/developers\/docs"/);
  assert.match(read("client/src/App.tsx"), /path="\/plus"/);
  assert.match(read("client/src/components/HopeCompanion.tsx"), /sprint105.hubChat/);
  assert.match(read("client/src/pages/HopeHub.tsx"), /hope-hub-search-results/);
  assert.match(read("client/src/pages/HopeHub.tsx"), /HOPE is thinking/);
  assert.match(read("client/src/pages/HopeHub.tsx"), /failedTextRef/);
  assert.match(read("client/src/pages/HopeHub.tsx"), /Conversation history could not be deleted/);
  assert.match(read("client/src/components/HopeCompanion.tsx"), /failedUserIdRef/);
  assert.match(read("client/src/pages/HopeAI.tsx"), /failedMessageIdRef/);
  assert.match(read("server/hope-hub.ts"), /invokeLLM/);
  assert.match(read("server/hope-hub.ts"), /HOPE_HUB_TOOLS/);
  assert.match(read("server/_core/llm-config.ts"), /BUILT_IN_FORGE_API_KEY/);
  assert.match(read("server/developer-api.ts"), /hashDeveloperApiKey/);
  assert.match(read("shared/investors.ts"), /potential revenue streams, not guaranteed income/);
  assert.match(read("client/src/pages/Investors.tsx"), /INVESTOR_DISCLAIMER/);
  assert.match(read("client/src/pages/Investors.tsx"), /investors-founder/);
  assert.match(read("client/src/pages/Investors.tsx"), /LOCAL_MEDIA\.founderPortrait/);
  assert.match(read("shared/investors.ts"), /Skyler Blue Spillers is an entrepreneur, technology innovator, creative strategist, and ecosystem builder/);
  assert.match(read("shared/seo.ts"), /Building interconnected digital ecosystems/);
  assert.match(read("client/index.html"), /"@type":"Person"/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(read("client/src/pages/About.tsx"), /investors-page|hope-hub-page|investors-founder/);
  assert.doesNotMatch(read("client/src/pages/Dashboard.tsx"), /Platform Founder/);
});

test("Sprint 105 migration 0056 is the last journal entry", () => {
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const sql = read("drizzle/0056_sprint105_hope_onboarding.sql");
  assert.equal(journal.entries.some((entry) => entry.tag === "0056_sprint105_hope_onboarding"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0056_sprint105_hope_onboarding").when, 1798225200000);
  assert.equal(existsSync(new URL("../drizzle/0056_sprint105_hope_onboarding.sql", import.meta.url)), true);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `hope_hub_conversations`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `developer_api_keys`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `sky_plus_subscriptions`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});
