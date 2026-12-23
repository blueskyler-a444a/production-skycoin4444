import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 78 wires the unified nav registry, explore drawer, and hub routes", () => {
  const app = read("client/src/App.tsx");
  const registry = read("client/src/lib/navRegistry.ts");
  const nav = read("client/src/components/Navigation.tsx");
  const mobile = read("client/src/components/MobileBottomNav.tsx");
  const parser = read("client/src/lib/voiceCommandParser.ts");
  const about = read("client/src/pages/About.tsx");

  assert.match(registry, /Social & Fun/);
  assert.match(registry, /Play & Give/);
  assert.match(registry, /Shop & Economy/);
  assert.match(registry, /Learn & Account/);
  assert.match(registry, /voiceAliases/);
  assert.match(nav, /ExploreAreasDrawer/);
  assert.match(nav, /Open explore destinations/);
  assert.match(mobile, /More \/ All/);
  assert.match(parser, /navRegistry/);
  assert.match(read("client/src/lib/voiceCommands.ts"), /navRegistry/);
  assert.match(app, /path="\/hangouts"/);
  assert.match(app, /path="\/studio"/);
  assert.match(app, /path="\/languages"/);
  assert.match(app, /path="\/activity"/);
  assert.match(app, /path="\/leaderboards" component=\{Leaderboards\}/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.doesNotMatch(about, /cyber-shell/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
