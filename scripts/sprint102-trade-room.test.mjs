import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("sprint 102 wires the day trade room without touching about", () => {
  const app = read("client/src/App.tsx");
  const nav = read("client/src/lib/navRegistry.ts");
  const lobby = read("client/src/pages/CasinoLobby.tsx");
  const social = read("client/src/pages/Social.tsx");
  const about = read("client/src/pages/About.tsx");
  const journal = JSON.parse(read("drizzle/meta/_journal.json"));
  assert.match(app, /path="\/trade-room"/);
  assert.match(app, /path="\/crypto"/);
  assert.match(app, /path="\/trading\/integrations"/);
  assert.match(app, /lazy\(\(\) => import\("\.\/pages\/TradeRoom"\)\)/);
  assert.match(nav, /path: "\/crypto"/);
  assert.match(nav, /path: "\/trade-room"/);
  assert.match(lobby, /href="\/crypto"/);
  assert.match(social, /skypulse-trade-room-link/);
  assert.match(read("client/src/pages/TradeRoom.tsx"), /TRADE_ROOM_DISCLAIMER/);
  assert.match(read("shared/trade-room.ts"), /Paper trading for education & fun — not financial advice/);
  assert.match(read("client/src/pages/TradeRoom.tsx"), /speechSynthesis/);
  assert.match(read("client/src/pages/TradeRoom.tsx"), /SIMULATED/);
  assert.match(read("shared/trading-center.ts"), /Educational and simulated trading only/);
  assert.match(read("server/_core/trpc.ts"), /tradeRoom.start/);
  assert.match(read("server/shared-price-service.ts"), /meme-coin-prices/);
  assert.match(read("server/shared-price-service.ts"), /COINMARKETCAP_API_KEY/);
  assert.match(read("server/trade-room-host.ts"), /invokeLLM/);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /lightweight-charts/);
  assert.doesNotMatch(read("server/trade-room-host.ts"), /BUILT_IN_FORGE_API_KEY/);
  assert.equal(journal.entries.some((entry) => entry.tag === "0053_sprint102_trade_room"), true);
  assert.equal(journal.entries.find((entry) => entry.tag === "0053_sprint102_trade_room").when, 1798214400000);
  assert.equal(existsSync(new URL("../drizzle/0053_sprint102_trade_room.sql", import.meta.url)), true);
  assert.doesNotMatch(about, /trade-room|Sky Trader/);
});
