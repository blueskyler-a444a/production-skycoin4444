import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("live audit fixes cover roulette CSP, redirects, cache, and sign-in wording", () => {
  assert.match(read("client/src/components/game-engine/PixiRouletteWheel.tsx"), /pixi\.js\/unsafe-eval/);
  assert.match(read("client/src/components/game-engine/PixiCrashGraph.tsx"), /pixi\.js\/unsafe-eval/);
  assert.match(read("client/src/components/game-engine/PixiRouletteWheel.tsx"), /RouletteWheelFallback/);
  assert.match(read("client/src/pages/GameRoulette.tsx"), /<RouletteTable[\s\S]*<GuestPlayChrome/);
  assert.match(read("client/src/pages/AICore.tsx"), /formatOptionalNumber\(aiUsage\?\.tokensRemaining\)/);
  assert.match(read("client/src/App.tsx"), /path="\/study-groups">\{\(\) => <Redirect to="\/sky-school" \/>\}/);
  assert.match(read("client/src/components/game-engine/OriginalsGame.tsx"), /kenoPicks\.length < 1/);
  assert.match(read("client/src/pages/Home.tsx"), /href: "\/creator"/);
  assert.match(read("client/src/pages/PowerUserTools.tsx"), /path: "\/security"/);
  assert.match(read("shared/route-meta.ts"), /Sign In · SKYCOIN4444/);
  assert.doesNotMatch(read("shared/route-meta.ts"), /PGP Sign In/);
  assert.match(read("client/src/pages/Settings.tsx"), /Sign in with email or PGP/);
  assert.match(read("client/src/pages/Dashboard.tsx"), /Sign in/);
  assert.match(read("shared/starter-quests.ts"), /Save your sign-in/);
  assert.match(read("client/src/pages/Messages.tsx"), /Sign in to open real-time chats/);
  assert.match(read("client/src/components/EmailAuthFlow.tsx"), /emailProviderConfigured/);
  assert.match(read("server/_core/static.ts"), /max-age=31536000, immutable/);
  assert.match(read("server/_core/static.ts"), /no-cache/);
  assert.match(read("railway.toml"), /healthcheckPath = "\/api\/ready"/);
  assert.match(read("railway.toml"), /overlapSeconds = 60/);
  assert.match(read("railway.toml"), /drainingSeconds = 20/);
  assert.match(read("client/src/main.tsx"), /installChunkReloadHandlers/);
  assert.match(read("client/src/components/StreakVaultClaimModal.tsx"), /streakVault\.shownDay/);
  assert.match(read("client/src/components/StarterQuestWidget.tsx"), /max-width: 767px/);
  assert.match(read("client/public/__manus__/debug-collector.js"), /pagehide/);
  assert.doesNotMatch(read("client/public/__manus__/debug-collector.js"), /beforeunload/);
  assert.match(read("client/src/pages/Notifications.tsx"), /enabled: Boolean\(user\)/);
  assert.match(read("server/_core/security-headers.ts"), /wasm-unsafe-eval/);
  assert.doesNotMatch(read("server/_core/security-headers.ts"), /'unsafe-eval'/);
});
