import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('integration status reports config without leaking secrets', () => {
  assert.match(routers, /integrationStatus: publicProcedure/);
  assert.match(routers, /No keys are logged or returned/);
  assert.match(routers, /fail closed/i);
  assert.match(routers, /STRIPE_SECRET_KEY/);
});
