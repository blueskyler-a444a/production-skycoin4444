import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 96 wires /vote, formula, nav, SkyPulse cards, and reusable wallets", () => {
  const app = read("client/src/App.tsx");
  const nav = read("client/src/lib/navRegistry.ts");
  const home = read("client/src/pages/Home.tsx");
  const vote = read("client/src/pages/Vote.tsx");
  const formula = read("client/src/pages/VoteFormula.tsx");
  const admin = read("client/src/pages/Admin.tsx");
  assert.match(app, /path="\/vote" component=\{Vote\}/);
  assert.match(app, /path="\/vote\/formula" component=\{VoteFormula\}/);
  assert.match(nav, /path: "\/vote"/);
  assert.match(home, /HomeVoteCards/);
  assert.match(vote, /Non-binding community polls/);
  assert.match(vote, /Your voting power/);
  assert.match(vote, /SkyPulse/);
  assert.match(formula, /How community voting power works/);
  assert.match(admin, /AdminVotePanel/);
  assert.match(read("server/wallets/index.ts"), /Sprint 97/);
  assert.match(read("shared/wallets.ts"), /6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN/);
  assert.match(read("shared/community-vote.ts"), /Non-binding community voting/);
  assert.doesNotMatch(vote, /profit|investment return|guaranteed payout/i);
  assert.match(read("server/routers.ts"), /communityVote: communityVoteRouter/);
  assert.match(read("server/routers.ts"), /wallets: walletsRouter/);
});
