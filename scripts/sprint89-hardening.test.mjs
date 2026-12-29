import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 89 wires guest blackjack first, demo chips, and fairness verify", () => {
  const app = read("client/src/App.tsx");
  const arcade = read("client/src/pages/Arcade.tsx");
  const home = read("client/src/pages/Home.tsx");
  const hero = read("client/src/components/HomeLiveHero.tsx");
  const blackjack = read("client/src/pages/GameBlackjack.tsx");
  const about = read("client/src/pages/About.tsx");
  assert.match(app, /path="\/game\/blackjack" component=\{GameBlackjack\}/);
  assert.match(app, /path="\/fair" component=\{FairVerify\}/);
  assert.match(app, /path="\/game\/coinflip" component=\{GameCoinflip\}/);
  assert.match(arcade, /featured-blackjack/);
  assert.match(arcade, /Blackjack first/);
  assert.match(home, /HomeLiveHero/);
  assert.match(hero, /Play Blackjack/);
  assert.match(hero, /\/game\/blackjack/);
  assert.ok(hero.indexOf("Play Blackjack") < hero.indexOf("Arcade"));
  assert.match(blackjack, /BlackjackTable/);
  assert.match(read("client/src/components/guest/BlackjackTable.tsx"), /Deal again/);
  assert.match(read("client/src/components/guest/BlackjackTable.tsx"), /Hit/);
  assert.match(read("client/src/components/guest/BlackjackTable.tsx"), /Stand/);
  assert.match(read("client/src/components/guest/BlackjackTable.tsx"), /Double/);
  assert.match(read("client/src/components/guest/BlackjackTable.tsx"), /Split/);
  assert.match(read("server/routers.ts"), /guestPlay: guestPlayRouter/);
  assert.match(read("server/_core/trpc.ts"), /guestPlay.dealBlackjack/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(about, /Play Blackjack/);
});
