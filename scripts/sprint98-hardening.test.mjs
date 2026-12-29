import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 98 wires the charity full-circle ledger, impact page, and additive hooks", () => {
  const app = read("client/src/App.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const charity = read("client/src/pages/Charity.tsx");
  const karma = read("client/src/pages/Karma.tsx");
  const about = read("client/src/pages/About.tsx");

  assert.match(app, /path="\/impact" component=\{Impact\}/);
  assert.match(app, /CommunityPotBar/);
  assert.match(read("client/src/App.tsx"), /CommunityPotBar/);
  assert.match(charity, /CharityFullCircleHub/);
  assert.match(charity, /CharityImpactCalculator/);
  assert.match(karma, /CharityImpactCalculator/);
  assert.match(read("client/src/pages/Impact.tsx"), /not tax-deductible|CHARITY_FULL_CIRCLE_DISCLAIMER/);
  assert.match(read("shared/charity-full-circle.ts"), /Actual charitable donations, when made, are made by the company/);
  assert.match(read("shared/charity-full-circle.ts"), /not tax-deductible/);
  assert.match(read("client/src/lib/celebrationFx.ts"), /charity-goal/);
  assert.match(read("client/src/pages/Profile.tsx"), /CharityImpactBadge/);
  assert.match(read("client/src/pages/Marketplace.tsx"), /modeledShopImpactLabel|community pot/);
  assert.match(read("client/src/components/guest/GuestQuickGame.tsx"), /GameImpactResult/);
  assert.match(read("client/src/pages/GamingForCharity.tsx"), /GameImpactResult/);
  assert.match(read("server/routers.ts"), /charityFullCircle: charityFullCircleRouter/);
  assert.match(read("drizzle/meta/_journal.json"), /0048_sprint98_charity_full_circle/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.doesNotMatch(about, /CharityFullCircleHub/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
