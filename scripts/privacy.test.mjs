import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('privacy summary exists and minimizes data claims', () => {
  assert.match(routers, /privacySummary: publicProcedure/);
  assert.match(routers, /private keys/);
  assert.match(routers, /minimize: true/);
});

test('GDPR request path remains', () => {
  assert.match(routers, /gdprRequest: protectedProcedure/);
  assert.match(routers, /data_export/);
  assert.match(routers, /data_deletion/);
});
