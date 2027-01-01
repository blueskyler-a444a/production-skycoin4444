import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 84 wires opt-in celebration FX, charity pledge cards, and page polish", () => {
  const app = read("client/src/App.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const charity = read("client/src/pages/Charity.tsx");
  const karma = read("client/src/pages/Karma.tsx");
  const about = read("client/src/pages/About.tsx");

  assert.match(app, /path="\/karma" component=\{Karma\}/);
  assert.match(app, /CelebrationFxLayer/);
  assert.match(nav, /CelebrationMuteToggle/);
  assert.match(read("client/src/lib/celebrationFx.ts"), /AudioContext/);
  assert.match(read("client/src/lib/celebrationFx.ts"), /prefers-reduced-motion/);
  assert.match(read("client/src/hooks/useCelebrationFx.ts"), /useCelebrationFx/);
  assert.match(read("client/src/components/TipButton.tsx"), /celebrate\("tip"/);
  assert.match(read("client/src/components/DailyWheelModal.tsx"), /Daily wheel disabled/);
  assert.match(read("client/src/components/CharityArcade.tsx"), /celebrate\("arcade-win"/);
  assert.match(read("client/src/components/CharityBossGoalCard.tsx"), /celebrate\("boss-unlock"/);
  assert.match(read("client/src/pages/DatingHome.tsx"), /celebrate\("dating-match"/);
  assert.match(charity, /CharityImpactCalculator/);
  assert.match(karma, /CharityImpactCalculator/);
  assert.match(read("client/src/components/CharityPledgeCard.tsx"), /charity-pledge-card/);
  assert.match(read("shared/charity-pledge.ts"), /SKY444T testnet utility credit/);
  assert.match(read("client/src/pages/Hangouts.tsx"), /page-shell-safe/);
  assert.match(read("client/src/pages/Reels.tsx"), /page-shell-safe/);
  assert.match(read("client/src/pages/SkySchoolAcademy.tsx"), /page-shell-safe/);
  assert.match(read("client/src/pages/DatingHome.tsx"), /page-shell-safe/);
  assert.match(read("client/src/pages/GamingHub.tsx"), /page-shell-safe/);
  assert.match(read("client/src/pages/Marketplace.tsx"), /page-shell-safe/);
  assert.match(read("client/src/pages/StudioHub.tsx"), /page-shell-safe/);
  assert.match(read("client/src/components/TrustFooterBadge.tsx"), /pb-40/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.doesNotMatch(about, /Charity Impact Calculator/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
