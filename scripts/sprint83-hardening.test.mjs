import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 83 wires flash drops, HOPE modes, translate, and creator studio", () => {
  const app = read("client/src/App.tsx");
  const shop = read("client/src/pages/Marketplace.tsx");
  const studio = read("client/src/pages/StudioHub.tsx");
  const hope = read("client/src/pages/HopeAI.tsx");
  const drawer = read("client/src/components/HopeCompanion.tsx");
  const social = read("client/src/pages/Social.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const messages = read("client/src/pages/Messages.tsx");
  const dating = read("client/src/pages/DatingHome.tsx");
  const languages = read("client/src/pages/LanguageExchange.tsx");
  const about = read("client/src/pages/About.tsx");
  const translation = read("server/translation-router.ts");

  assert.match(app, /path="\/shop" component=\{Marketplace\}/);
  assert.match(app, /path="\/ai" component=\{HopeAI\}/);
  assert.match(app, /path="\/studio" component=\{StudioHub\}/);
  assert.match(shop, /FlashDropsGroupBuyPanel/);
  assert.match(shop, /Flash Drops|FLASH DROPS/);
  assert.match(studio, /Creator Earnings & Charity Impact Studio/);
  assert.match(studio, /Export CSV/);
  assert.match(hope, /HopeModeSelector/);
  assert.match(hope, /assistantMode/);
  assert.match(drawer, /HopeModeSelector/);
  assert.match(social, /InlineTranslateButton/);
  assert.match(boards, /InlineTranslateButton/);
  assert.match(messages, /InlineTranslateButton/);
  assert.match(dating, /InlineTranslateButton/);
  assert.match(languages, /InlineTranslateButton/);
  assert.match(translation, /translateText/);
  assert.match(read("server/routers.ts"), /sprint83: sprint83Router/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.doesNotMatch(about, /Flash Drops/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
