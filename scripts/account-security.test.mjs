import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cookies = readFileSync(new URL('../server/_core/cookies.ts', import.meta.url), 'utf8');
const sdk = readFileSync(new URL('../server/_core/sdk.ts', import.meta.url), 'utf8');
const oauth = readFileSync(new URL('../server/_core/oauth.ts', import.meta.url), 'utf8');
const pgp = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');
const auth = readFileSync(new URL('../server/auth.router.ts', import.meta.url), 'utf8');

test('session cookies use httpOnly, secure, and stricter sameSite', () => {
  assert.match(cookies, /httpOnly: true/);
  assert.match(cookies, /sameSite: "lax"/);
  assert.match(cookies, /secure: isSecureRequest/);
});

test('default session lifetime is not one year', () => {
  assert.doesNotMatch(sdk, /ONE_YEAR_MS/);
  assert.match(sdk, /SESSION_TTL_MS/);
  assert.doesNotMatch(oauth, /ONE_YEAR_MS/);
  assert.match(oauth, /status\(410\)/);
  assert.match(oauth, /PGP key signed-challenge authentication only/);
  assert.match(pgp, /8 \* 60 \* 60 \* 1000/);
});

test('local password login is disabled with basic validation', () => {
  assert.match(auth, /Local password login is disabled/);
  assert.match(auth, /PGP key signed-challenge authentication only/);
  assert.match(auth, /z\.string\(\)\.email\(\)/);
  assert.match(auth, /z\.string\(\)\.min\(8\)/);
});
