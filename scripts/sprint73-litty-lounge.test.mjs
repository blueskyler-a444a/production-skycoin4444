import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 73 registers the Litty Lounge board, gate, and lounge hooks", () => {
  const app = read("client/src/App.tsx");
  const boards = read("client/src/pages/Boards.tsx");
  const lounge = read("client/src/components/LittyLounge.tsx");
  const shared = read("shared/imageboards.ts");
  const sql = read("drizzle/0026_litty_smokers_lounge_board.sql");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.match(app, /path="\/boards\/:slug"/);
  assert.match(shared, /slug: "litty"/);
  assert.match(shared, /Smokers Lounge \/ Litty Group/);
  assert.match(boards, /litty-board-card|21\+ LITTY LOUNGE/);
  assert.match(lounge, /I'm 21\+ — Enter the Litty Lounge|I&apos;m 21\+ — Enter the Litty Lounge/);
  assert.match(lounge, /Join the Rotation/);
  assert.match(lounge, /Pass the Vibe/);
  assert.match(lounge, /Play lo-fi pad/);
  assert.match(shared, /What's playing right now\?/);
  assert.match(lounge, /LITTY_PROMPT_CHIPS/);
  assert.match(boards, /\/modlog/);
  assert.match(sql, /litty_lounge_presence/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0026_litty_smokers_lounge_board"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0024_universal_tips_dating_calling"), true);
  assert.equal(journal.entries.some((entry) => entry.tag === "0025_skypulse_autopost_engine"), true);
  assert.equal(existsSync(new URL("../drizzle/0026_litty_smokers_lounge_board.sql", import.meta.url)), true);
});

test("Sprint 73 keeps About portraits, OAuth 410, and fail-closed env defaults", () => {
  assert.match(read("client/src/pages/About.tsx"), /LOCAL_MEDIA\.founderPortrait/);
  assert.match(read("client/src/pages/About.tsx"), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read(".env.example"), /PGP_REGISTRATION_ENABLED=false/);
});
