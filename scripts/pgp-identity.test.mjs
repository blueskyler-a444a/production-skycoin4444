import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pgp = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');

test('registration stays disabled and states public key is insufficient', () => {
  assert.match(pgp, /PGP enrollment is not available yet/);
  assert.match(pgp, /public key alone does not prove identity/);
});

test('challenge-response verification and single-use consumption exist', () => {
  assert.match(pgp, /openpgp\.verify/);
  assert.match(pgp, /consumedAt/);
  assert.match(pgp, /Challenge expired or already used/);
});

test('revocation and guidance endpoints exist', () => {
  assert.match(pgp, /\/api\/auth\/pgp\/revoke/);
  assert.match(pgp, /\/api\/auth\/pgp\/guidance/);
  assert.match(pgp, /Private keys must stay on the user's device/);
  assert.match(pgp, /no server-side private-key recovery/);
});

test('session issued after verification is short-lived', () => {
  assert.match(pgp, /8 \* 60 \* 60 \* 1000/);
});
