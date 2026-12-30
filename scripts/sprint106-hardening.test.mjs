import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("sprint 106 ships granular token flags, no-cash-value label, and last migration", () => {
  const flags = read("shared/token-features.ts");
  assert.match(flags, /ENABLE_TOKEN_REWARDS/);
  assert.match(flags, /ENABLE_TOKEN_TIPS/);
  assert.match(flags, /ENABLE_TOKEN_TRANSFERS/);
  assert.match(flags, /ENABLE_TOKEN_STAKING/);
  assert.match(flags, /ENABLE_TOKEN_SWAPS/);
  assert.match(flags, /ENABLE_WALLET/);
  assert.match(flags, /ENABLE_TOKEN_WAGERS/);
  assert.match(flags, /ENABLE_TOKEN_FIAT_SALES/);
  assert.match(flags, /ENABLE_PAYOUTS/);
  assert.match(flags, /SKY444T is a testnet utility credit with no cash value/);
  assert.match(read(".env.example"), /ENABLE_TOKEN_FIAT_SALES=false/);
  assert.match(read(".env.example"), /ENABLE_PAYOUTS=false/);
  assert.match(read("client/src/pages/Wallet.tsx"), /wallet-page/);
  assert.match(read("client/src/pages/Transfer.tsx"), /transfer-page/);
  assert.match(read("client/src/pages/StakingPortal.tsx"), /TOKEN_STAKING_APR_LABEL/);
  assert.match(read("shared/token-features.ts"), /testnet rewards, no cash value/);
  assert.match(read("client/src/pages/TipJar.tsx"), /tip-jar-page/);
  assert.match(read("client/src/App.tsx"), /path="\/transfer"/);
  assert.match(read("client/src/App.tsx"), /Sky444tValueLabel/);
  assert.doesNotMatch(read("client/src/pages/About.tsx"), /ENABLE_TOKEN_REWARDS/);
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.equal(journal.entries.some((entry) => entry.tag === "0057_sprint106_token_features"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0057_sprint106_token_features")?.when, 1798228800000);
  assert.equal(journal.entries.at(-1).tag, "0058_sprint95_friends_chat_calls");
  assert.equal(journal.entries.at(-1).when, 1798240000000);
});
