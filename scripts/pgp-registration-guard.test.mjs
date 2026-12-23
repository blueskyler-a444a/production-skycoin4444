import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const route = readFileSync('server/_core/pgp-auth.ts', 'utf8');
const docs = readFileSync('SECURITY_FINDINGS_PGP.md', 'utf8');
const flag = readFileSync('server/_core/pgp-flag.ts', 'utf8');

test('PGP registration is gated by ENABLE_PGP_REGISTRATION and requires proof-of-possession', () => {
  const registration = route.slice(route.indexOf('app.post("/api/auth/pgp/register"'), route.indexOf('app.post("/api/auth/pgp/preview"'));
  assert.match(registration, /isPgpRegistrationEnabled/);
  assert.match(registration, /503/);
  assert.match(registration, /verifySignedChallenge/);
  assert.match(registration, /challengeId/);
  assert.match(flag, /ENABLE_PGP_REGISTRATION/);
  assert.match(route, /\/api\/auth\/pgp\/register\/challenge/);
});

test('PGP security findings document signed-challenge enrollment and remaining review', () => {
  assert.match(docs, /proof-of-possession/i);
  assert.match(docs, /ENABLE_PGP_REGISTRATION/);
});
