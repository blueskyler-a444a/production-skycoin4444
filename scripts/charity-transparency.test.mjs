import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('charity transparency note distinguishes pledges from verified donations', () => {
  assert.match(routers, /transparencyNote: publicProcedure/);
  assert.match(routers, /Pledges and simulated amounts are not verified transfers/);
  assert.match(routers, /No funds were moved or recorded/);
  assert.match(routers, /noFundsMoved: true/);
});

test('donation endpoint remains fail-closed', () => {
  assert.match(routers, /Charity donation processing is not connected yet/);
});
