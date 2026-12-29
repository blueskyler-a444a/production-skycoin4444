import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 87 upgrades SkyPulse with organic personas, Groq, and admin burst controls", () => {
  const engine = read("server/services/skyPulseEngine.ts");
  const fallbacks = read("server/services/skyPulseFallbacks.ts");
  const scheduler = read("server/services/skyPulseScheduler.ts");
  const admin = read("client/src/pages/Admin.tsx");
  const social = read("client/src/pages/Social.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const env = read(".env.example");

  assert.match(engine, /GROQ_API_KEY/);
  assert.match(engine, /community bot/);
  assert.match(engine, /\\belevate\\b/);
  assert.match(engine, /hashtagCount/);
  assert.match(engine, /emojiCount/);
  assert.match(engine, /isDuplicateContent/);
  assert.match(engine, /litty-nightowl/);
  assert.match(fallbacks, /soft-seventeen-again/);
  assert.match(fallbacks, /litty-whats-playing/);
  assert.match(fallbacks, /karma-mistake-jar/);
  assert.match(scheduler, /shouldSkipQuietTick/);
  assert.match(scheduler, /quietHourWeight/);
  assert.match(admin, /skypulse-pause/);
  assert.match(admin, /skypulse-resume/);
  assert.match(admin, /skypulse-burst/);
  assert.match(admin, /Recent pulse log/);
  assert.match(social, /community bot/);
  assert.match(boards, /community bot/);
  assert.match(env, /ENABLE_SKYPULSE_AUTOPOST=false/);
  assert.match(env, /GROQ_API_KEY=/);
  assert.match(read("server/operator-router.ts"), /skyPulseBurst/);
  assert.match(read("server/operator-router.ts"), /adminProcedure/);
});

test("Sprint 87 leaves founder portraits and About bio copy unchanged", () => {
  const blob = execSync("git hash-object client/src/pages/About.tsx", { encoding: "utf8" }).trim();
  assert.equal(blob, "d6ef3cb4a8bdd5a6ec53b362e17c63c1d74c29d7");
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
