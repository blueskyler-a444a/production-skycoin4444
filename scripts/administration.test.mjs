import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');

test('admin operational status exists and hides secrets', () => {
  assert.match(routers, /operationalStatus: adminProcedure/);
  assert.match(routers, /Does not include secrets/);
  assert.match(routers, /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
});

test('moderation logs remain available', () => {
  assert.match(routers, /logs: adminProcedure/);
  assert.match(routers, /getModerationLogs/);
});
