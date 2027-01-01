import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 74 wires voice accessibility, expanded nav, and Track Eyes default off", () => {
  const app = read("client/src/App.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const dating = read("client/src/pages/DatingHome.tsx");
  const gaming = read("client/src/pages/GamingHub.tsx");
  const parser = read("client/src/lib/voiceCommandParser.ts");
  const registry = read("client/src/lib/navRegistry.ts");
  const ducker = read("client/src/lib/audioDucker.ts");
  const hud = read("client/src/components/VoiceControlBar.tsx");
  const about = read("client/src/pages/About.tsx");

  assert.match(app, /VoiceAccessibilityProvider/);
  assert.match(app, /VoiceControlBar/);
  assert.match(app, /AreaShortcutBar/);
  assert.match(registry, /Dating & Spoil/);
  assert.match(registry, /Messages & Calls/);
  assert.match(nav, /ExploreAreasDrawer/);
  assert.match(nav, /HeaderAccessibilityButton/);
  assert.match(dating, /Try Spoil/);
  assert.match(dating, /Tip 500/);
  assert.match(dating, /Charity Date Raffle/);
  assert.match(dating, /18\+/);
  assert.doesNotMatch(gaming, /CharityWagerVoicePanel/);
  assert.match(parser, /track eyes/);
  assert.match(parser, /stop tracking eyes/);
  assert.match(parser, /navRegistry/);
  assert.match(registry, /\/boards\/litty/);
  assert.match(registry, /smokers lounge/);
  assert.match(read("client/src/components/AreaShortcutBar.tsx"), /\/boards\/litty/);
  assert.match(ducker, /linearRampToValueAtTime/);
  assert.match(hud, /Track Eyes/);
  assert.match(read("client/src/lib/voiceA11ySettings.ts"), /trackEyes: false/);
  assert.match(read("client/src/components/DwellClickLayer.tsx"), /a11y\.trackEyes/);
  assert.doesNotMatch(about, /cyber-shell/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
