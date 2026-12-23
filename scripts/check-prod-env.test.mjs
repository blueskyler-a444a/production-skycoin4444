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

test('accepts Railway staging MySQL URLs and treats Redis as optional', () => {
  const result = validateProdEnv({
    NODE_ENV: 'production',
    PORT: '3000',
    TRUST_PROXY: '1',
    DATABASE_URL: 'mysql://root:strong-secret@mysql.railway.internal:3306/railway',
    JWT_SECRET: 's'.repeat(64),
    PUBLIC_URL: 'https://staging.skycoin4444.com',
    CANONICAL_ORIGIN: 'https://staging.skycoin4444.com',
    ENABLE_FINANCIAL_FEATURES: 'false',
    ENABLE_PGP_REGISTRATION: 'false',
  }, { railwayStaging: true });
  assert.equal(result.ok, true, result.failures.join('; '));
  assert.match(result.warnings.join('\n'), /REDIS_URL is unset/);
});

test('rejects unresolved Railway references and enabled PGP aliases', () => {
  const result = validateProdEnv({
    ...valid,
    DATABASE_URL: '${{MySQL.MYSQL_URL}}',
    ENABLE_PGP_REGISTRATION: 'true',
    PGP_REGISTRATION_ENABLED: 'false',
  });
  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /unresolved Railway reference/);
  assert.match(result.failures.join('\n'), /PGP registration must stay false|must match/);
});

test('rejects partial S3-compatible storage configuration', () => {
  const result = validateProdEnv({
    ...valid,
    S3_BUCKET: 'skycoin-media',
  });
  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /S3-compatible storage is only partly configured/);
});

test('accepts complete S3-compatible storage without requiring it', () => {
  const unset = validateProdEnv(valid);
  assert.equal(unset.ok, true, unset.failures.join('; '));
  assert.match(unset.warnings.join('\n'), /Object storage is unset/);
  const configured = validateProdEnv({
    ...valid,
    S3_BUCKET: 'skycoin-media',
    S3_REGION: 'auto',
    S3_ACCESS_KEY_ID: 'example-access-key',
    S3_SECRET_ACCESS_KEY: 'example-secret-key',
    S3_ENDPOINT: 'https://example.r2.cloudflarestorage.com',
  });
  assert.equal(configured.ok, true, configured.failures.join('; '));
  assert.match(configured.warnings.join('\n'), /S3-compatible object storage is configured/);
});

test('accepts a blank Sentry DSN and rejects an invalid one', () => {
  const unset = validateProdEnv(valid);
  assert.equal(unset.ok, true, unset.failures.join('; '));
  assert.match(unset.warnings.join('\n'), /SENTRY_DSN is unset/);
  const invalid = validateProdEnv({ ...valid, SENTRY_DSN: 'https://not-a-dsn' });
  assert.equal(invalid.ok, false);
  assert.match(invalid.failures.join('\n'), /SENTRY_DSN must be a valid Sentry DSN/);
  const configured = validateProdEnv({
    ...valid,
    SENTRY_DSN: 'https://publickey99@o123.ingest.sentry.io/456',
  });
  assert.equal(configured.ok, true, configured.failures.join('; '));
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
