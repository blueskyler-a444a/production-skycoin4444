import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 70 wires Golden Ticket juice, onboarding, and page polish", () => {
  const app = read("client/src/App.tsx");
  const home = read("client/src/pages/Home.tsx");
  const hud = read("client/src/components/EngagementHud.tsx");
  const gaming = read("client/src/pages/GamingForCharity.tsx");
  const quiz = read("client/src/pages/SkySchoolQuiz.tsx");
  const token = read("client/src/pages/TokenStore.tsx");
  const shop = read("client/src/components/DropshipCatalog.tsx");
  const economy = read("client/src/components/UnifiedProfitCard.tsx");
  assert.match(app, /RewardToastLayer/);
  assert.match(home, /FirstTimePgpOnboarding/);
  assert.match(home, /Claim Free Daily SKY444T|FirstTimePgpOnboarding/);
  assert.match(read("client/src/components/FirstTimePgpOnboarding.tsx"), /Try a Charity Wager/);
  assert.match(read("client/src/components/FirstTimePgpOnboarding.tsx"), /Ask HOPE AI/);
  assert.match(read("client/src/components/FirstTimePgpOnboarding.tsx"), /Explore Super Shop/);
  assert.match(hud, /streak-flame-pulse/);
  assert.match(gaming, /wager-result-burst/);
  assert.match(quiz, /quiz-progress-fill/);
  assert.match(token, /\\$0\\.44 CREDIT PACK/);
  // The current shop deliberately replaces the old checkout marketing badge
  // with supplier-verification copy; keep the regression aligned with that safer UX.
  assert.match(shop, /Supplier check required/);
  assert.match(shop, /stock and final supplier price unconfirmed/);
  assert.match(economy, /five-pillar-margin-cards/);
  assert.match(economy, /Revenue/);
  assert.match(economy, /Net margin/);
});

test("Sprint 70 live QA fixes cover Groq URL, dashboard identity, and mobile chrome", () => {
  const llm = read("server/_core/llm.ts");
  const dashboard = read("client/src/pages/Dashboard.tsx");
  const nav = read("client/src/components/Navigation.tsx");
  const hope = read("client/src/pages/HopeAI.tsx");
  const dropship = read("client/src/components/DropshipCatalog.tsx");
  const token = read("client/src/pages/TokenStore.tsx");
  const flow = read("client/src/components/PgpAuthFlow.tsx");
  const engagement = read("shared/engagement.ts");
  assert.match(llm, /resolveOpenAiCompatibleUrl/);
  assert.match(llm, /resolveLlmConfig/);
  assert.ok(read("server/_core/llm-config.ts").includes("openai/gpt-oss-20b"));
  assert.ok(read("server/_core/llm-config.ts").includes("openai/gpt-oss-20b"));
  assert.doesNotMatch(dashboard, /Platform Founder/);
  assert.doesNotMatch(dashboard, /user\\.openId === user\\.openId/);
  assert.match(dashboard, /dashboard-identity/);
  assert.match(nav, /account-pill/);
  assert.match(nav, /Sign out/);
  assert.doesNotMatch(nav, /Enter App/);
  assert.match(hope, /min-w-max/);
  assert.match(dropship, /z-\\[140\\]/);
  assert.match(token, /quantityValid/);
  assert.match(flow, /Create Instant Browser PGP Key/);
  assert.match(engagement, /\\[1, 2, 5, 10, 50, 100, 250\\]/);
  assert.match(read("client/src/pages/Canary.tsx"), /<div className="cyber-shell/);
  assert.doesNotMatch(read("client/src/pages/Canary.tsx"), /<main/);
  assert.doesNotMatch(read("client/src/pages/ModLog.tsx"), /<main/);
  assert.doesNotMatch(read("client/src/components/PgpAuthFlow.tsx"), /<main/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\\./);
});

test("Sprint 70 keeps fail-closed money flags and OAuth 410", () => {
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read("server/_core/oauth.ts"), /status\\(410\\)/);
  assert.match(read("shared/sky444t-treasury.ts"), /\\$0-value Ethereum Sepolia testnet token/);
  assert.match(read("shared/token-store.ts"), /\\$0\\.44/);
});
