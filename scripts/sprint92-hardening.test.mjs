import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 92 adds guest-friendly Quick Play skill games without casino routes", () => {
  const app = read("client/src/App.tsx");
  const hub = read("client/src/pages/PlayHub.tsx");
  const play = read("client/src/pages/PlayGame.tsx");
  const shared = read("shared/casual-play.ts");
  const router = read("server/casual-play-router.ts");
  const trpc = read("server/_core/trpc.ts");
  const about = read("client/src/pages/About.tsx");

  assert.match(app, /path="\/play"/);
  assert.match(app, /path="\/play\/:gameId"/);
  assert.match(hub, /quick-play-section/);
  assert.match(play, /play-signin-prompt/);
  assert.match(play, /One-tap restart/);
  assert.match(shared, /Sky Stack/);
  assert.match(shared, /Tap Flyer/);
  assert.match(shared, /Daily Word/);
  assert.match(shared, /Sky Quiz/);
  assert.match(shared, /Sky Stack/);
  assert.match(shared, /Tap Flyer/);
  assert.doesNotMatch(read("client/src/pages/PlayHub.tsx"), /blackjack|roulette/i);
  assert.match(router, /submitScore/);
  assert.match(trpc, /casualPlay.submitScore/);
  assert.match(read("client/src/lib/playFx.ts"), /navigator.vibrate/);
  assert.match(read("client/src/lib/playFx.ts"), /prefers-reduced-motion/);
  assert.equal(existsSync(new URL("../THIRD_PARTY_NOTICES", import.meta.url)), true);
  assert.match(read("THIRD_PARTY_NOTICES"), /pixi.js/);
  assert.match(read("THIRD_PARTY_NOTICES"), /MIT/);
  assert.match(read("package.json"), /"pixi.js": "8.24.0"/);
  assert.match(read("drizzle/0040_sprint92_casual_play.sql"), /casual_play_scores/);
  assert.match(read("drizzle/meta/_journal.json"), /0040_sprint92_casual_play/);
  assert.match(read("drizzle/meta/_journal.json"), /1798200000000/);
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.equal(journal.entries.at(-1).tag, "0040_sprint92_casual_play");
  assert.equal(journal.entries.at(-1).when, 1798200000000);
  assert.ok(journal.entries.at(-1).when > Math.max(...journal.entries.slice(0, -1).map((entry) => entry.when)));
  const blob = execSync("git hash-object client/src/pages/About.tsx", { encoding: "utf8" }).trim();
  assert.equal(blob, "d6ef3cb4a8bdd5a6ec53b362e17c63c1d74c29d7");
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(play, /blackjack|roulette|slot machine/i);
});
