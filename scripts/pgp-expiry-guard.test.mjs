import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');

test('PGP login rechecks challenge expiry after signature verification', () => {
  const loginVerify = source.indexOf('app.post("/api/auth/pgp/verify"');
  const verifyStart = source.indexOf('const verified = await verifySignedChallenge', loginVerify);
  const expiryRecheck = source.indexOf('const consumedAt = new Date();', verifyStart);
  const conditionalConsume = source.indexOf('gt(pgpLoginChallenges.expiresAt, consumedAt)', expiryRecheck);
  assert.ok(verifyStart >= 0, 'signature verification call must exist');
  assert.ok(expiryRecheck > verifyStart, 'fresh expiry timestamp must be taken after signature verification');
  assert.ok(conditionalConsume > expiryRecheck, 'atomic consume must require expiry after the fresh timestamp');
});
