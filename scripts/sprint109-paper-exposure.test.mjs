import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 109 exposes marked value and concentration for open paper positions", () => {
  const page = read("client/src/pages/TradeRoom.tsx");
  assert.match(page, /data-testid="trade-room-exposure"/);
  assert.match(page, /Open exposure monitor/);
  assert.match(page, /Known market value of open paper positions/);
  assert.match(page, /positionExposure\.knownTotal/);
  assert.match(page, /Math\.abs\(position\.qty \* price\)/);
  assert.match(page, /at least half of known exposure/i);
  assert.match(page, /No open paper positions/);
});

test("Sprint 109 does not disguise missing quotes as a complete exposure total", () => {
  const page = read("client/src/pages/TradeRoom.tsx");
  assert.match(page, /missingCount/);
  assert.match(page, /total exposure is incomplete/);
  assert.match(page, /Quote unavailable/);
  assert.match(page, /SIMULATED/);
  assert.match(page, /snapshot\.data\?\.board\.quotes/);
});
