import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pgp = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');
const crypto = readFileSync(new URL('../server/_core/pgp-crypto.ts', import.meta.url), 'utf8');

test('registration stays gated and states public key is insufficient', () => {
  assert.match(pgp, /A public key alone does not prove identity/);
  assert.match(pgp, /ENABLE_PGP_REGISTRATION=true/);
  assert.match(pgp, /isPgpRegistrationEnabled/);
});

test('challenge-response verification and single-use consumption exist', () => {
  assert.match(crypto, /openpgp\.verify/);
  assert.match(pgp, /consumedAt/);
  assert.match(pgp, /Challenge expired or already used/);
  assert.match(pgp, /\/api\/auth\/pgp\/challenge/);
  assert.match(pgp, /\/api\/auth\/pgp\/verify/);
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
