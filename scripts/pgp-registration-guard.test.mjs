import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const route = readFileSync('server/_core/pgp-auth.ts', 'utf8');
const docs = readFileSync('SECURITY_FINDINGS_PGP.md', 'utf8');

test('PGP registration is unconditionally disabled until proof-of-possession ships', () => {
  const registration = route.slice(route.indexOf('app.post("/api/auth/pgp/register"'), route.indexOf('// Issue a short-lived, single-use challenge'));
  assert.match(registration, /503/);
  assert.match(registration, /proof-of-possession/i);
  assert.doesNotMatch(registration, /PGP_REGISTRATION_ENABLED/);
  assert.doesNotMatch(registration, /upsertUser|pgpIdentities\)\.values/);
});

test('PGP security findings explicitly block public enrollment pending client proof and review', () => {
  assert.match(docs, /Registration does not prove possession of the private key/);
  assert.match(docs, /No browser-side signing flow is present/);
});
