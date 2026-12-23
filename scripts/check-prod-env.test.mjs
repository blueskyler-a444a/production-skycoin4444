import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProdEnv } from './check-prod-env.mjs';

const valid = {
  NODE_ENV: 'production',
  DATABASE_URL: 'mysql://skycoin:strong-secret@db:3306/skycoin4444',
  REDIS_URL: 'redis://redis:6379',
  JWT_SECRET: 's'.repeat(64),
  PUBLIC_URL: 'https://skycoin4444.com',
  CANONICAL_ORIGIN: 'https://skycoin4444.com',
  DB_PASSWORD: 'strong-secret',
  DB_ROOT_PASSWORD: 'strong-root-secret',
  ENABLE_FINANCIAL_FEATURES: 'false',
  PGP_REGISTRATION_ENABLED: 'false',
};

test('accepts isolated production configuration', () => {
  const result = validateProdEnv(valid);
  assert.equal(result.ok, true, result.failures.join('; '));
});

test('accepts isolated staging configuration', () => {
  const result = validateProdEnv({
    ...valid,
    PUBLIC_URL: 'https://staging.skycoin4444.com',
    CANONICAL_ORIGIN: 'https://staging.skycoin4444.com',
  });
  assert.equal(result.ok, true, result.failures.join('; '));
});

test('rejects mixed staging and production origins', () => {
  const result = validateProdEnv({
    ...valid,
    PUBLIC_URL: 'https://staging.skycoin4444.com',
    CANONICAL_ORIGIN: 'https://skycoin4444.com',
  });
  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /same origin|staging PUBLIC_URL/);
});

test('rejects short secrets, default passwords, and enabled financial features', () => {
  const result = validateProdEnv({
    ...valid,
    JWT_SECRET: 'short',
    DB_PASSWORD: 'password',
    ENABLE_FINANCIAL_FEATURES: 'true',
  });
  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /JWT_SECRET/);
  assert.match(result.failures.join('\n'), /DB_PASSWORD/);
  assert.match(result.failures.join('\n'), /ENABLE_FINANCIAL_FEATURES/);
});
