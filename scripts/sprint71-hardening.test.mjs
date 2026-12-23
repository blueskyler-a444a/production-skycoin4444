import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 71 wires universal TipButton surfaces, dating, and calling", () => {
  const tip = read("client/src/components/TipButton.tsx");
  const social = read("client/src/pages/Social.tsx");
  const live = read("client/src/pages/VideoLiveHub.tsx");
  const streaming = read("client/src/pages/Streaming.tsx");
  const messages = read("client/src/pages/Messages.tsx");
  const dating = read("client/src/pages/DatingHome.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const economy = read("client/src/pages/Economy.tsx");
  const admin = read("client/src/pages/Admin.tsx");
  const about = read("client/src/pages/About.tsx");
  assert.match(tip, /TIP_QUICK_AMOUNTS/);
  assert.match(tip, /TIP_GIFT_BADGES/);
  assert.match(read("shared/universal-tips.ts"), /Rose/);
  assert.match(read("shared/universal-tips.ts"), /Spotlight/);
  assert.match(social, /surface="social-post"/);
  assert.match(social, /surface="social-comment"/);
  assert.match(live, /LiveTipBanner/);
  assert.match(live, /surface="live-chat"/);
  assert.match(streaming, /LiveTipBanner/);
  assert.match(messages, /RTCPeerConnection/);
  assert.match(messages, /getUserMedia/);
  assert.match(messages, /Burn after reading/);
  assert.match(messages, /PGP E2E/);
  assert.match(dating, /Charity Date Raffles/);
  assert.match(dating, /18\+/);
  assert.match(dating, /Super-Gift/);
  assert.match(boards, /surface="board-thread"/);
  assert.match(read("client/src/lib/navRegistry.ts"), /path: "\/dating"/);
  assert.match(read("client/src/lib/navRegistry.ts"), /path: "\/messages"/);
  assert.match(nav, /navRegistry/);
  assert.match(economy, /tip-margin-card/);
  assert.match(admin, /admin-tip-margin/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(about, /cyber-shell/);
});

test("Sprint 71 migration 0024 stays idempotent and journaled after 0022", () => {
  const sql = read("drizzle/0024_universal_tips_dating_calling.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  const tags = journal.entries.map((entry) => entry.tag);
  assert.equal(tags.includes("0024_universal_tips_dating_calling"), true);
  assert.ok(tags.indexOf("0022_dropship_token_store_ai_metering") < tags.indexOf("0024_universal_tips_dating_calling"));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `universal_tips`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
});
