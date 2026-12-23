#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { parseEnvText, isPlaceholder, isValidHttpsUrl, isValidMysqlUrl } from './env-utils.mjs';

const PRODUCTION_ORIGIN = 'https://skycoin4444.com';
const STAGING_ORIGIN = 'https://staging.skycoin4444.com';

function originOf(value) {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function isRedisUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'redis:' || url.protocol === 'rediss:';
  } catch {
    return false;
  }
}

export function validateProdEnv(env, options = {}) {
  const failures = [];
  const warnings = [];
  const required = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET', 'PUBLIC_URL', 'CANONICAL_ORIGIN'];
  for (const key of required) {
    if (!env[key]?.trim() || isPlaceholder(env[key])) failures.push(`${key} is missing or a placeholder`);
  }
  if ((env.JWT_SECRET ?? '').length < 48) failures.push('JWT_SECRET must contain at least 48 characters');
  if (env.DATABASE_URL && !isValidMysqlUrl(env.DATABASE_URL)) {
    failures.push('DATABASE_URL must be a valid MySQL URL with a non-placeholder password');
  }
  if (env.REDIS_URL && !isRedisUrl(env.REDIS_URL)) failures.push('REDIS_URL must be a redis:// or rediss:// URL');
  for (const key of ['PUBLIC_URL', 'CANONICAL_ORIGIN', 'VITE_PUBLIC_URL']) {
    if (!env[key]) continue;
    if (!isValidHttpsUrl(env[key])) failures.push(`${key} must be a valid absolute HTTPS URL`);
  }
  const publicOrigin = originOf(env.PUBLIC_URL);
  const canonicalOrigin = originOf(env.CANONICAL_ORIGIN);
  if (publicOrigin && canonicalOrigin && publicOrigin !== canonicalOrigin) {
    failures.push('PUBLIC_URL and CANONICAL_ORIGIN must use the same origin');
  }
  if (canonicalOrigin && ![PRODUCTION_ORIGIN, STAGING_ORIGIN].includes(canonicalOrigin)) {
    warnings.push('CANONICAL_ORIGIN is neither the production apex nor the staging host');
  }
  if (env.PUBLIC_URL?.includes('staging.') && env.CANONICAL_ORIGIN === PRODUCTION_ORIGIN) {
    failures.push('staging PUBLIC_URL cannot be paired with the production CANONICAL_ORIGIN');
  }
  if (env.CANONICAL_ORIGIN?.includes('staging.') && env.PUBLIC_URL === PRODUCTION_ORIGIN) {
    failures.push('staging CANONICAL_ORIGIN cannot be paired with the production PUBLIC_URL');
  }
  for (const key of ['DB_PASSWORD', 'DB_ROOT_PASSWORD']) {
    if (!env[key]) continue;
    if (isPlaceholder(env[key]) || /^(password|skycoin|changeme|admin)$/i.test(env[key])) {
      failures.push(`${key} is a default or placeholder password`);
    }
  }
  if (env.PGP_REGISTRATION_ENABLED !== 'false') {
    failures.push('PGP_REGISTRATION_ENABLED must be false until proof-of-possession enrollment and independent review are complete');
  }
  if (env.ENABLE_FINANCIAL_FEATURES !== 'false') {
    if (options.allowReviewedFinancialFeatures && env.FINANCIAL_FEATURES_REVIEW_ACK === 'reviewed') {
      warnings.push('ENABLE_FINANCIAL_FEATURES is true after an explicit review acknowledgement');
    } else {
      failures.push('ENABLE_FINANCIAL_FEATURES must be false unless an independent review acknowledgement is present');
    }
  }
  if (env.NODE_ENV && env.NODE_ENV !== 'production') {
    warnings.push('NODE_ENV is not production');
  }
  return { ok: failures.length === 0, failures, warnings };
}

function readEnvFile(path) {
  if (!existsSync(path)) {
    console.error(`Missing ${path}`);
    process.exit(1);
  }
  return parseEnvText(readFileSync(path, 'utf8'));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const fileFlag = process.argv.indexOf('--file');
  const envPath = fileFlag >= 0 ? process.argv[fileFlag + 1] : (process.env.ENV_FILE || '.env.production');
  const env = process.argv.includes('--from-env')
    ? { ...readEnvFile(envPath), ...process.env }
    : readEnvFile(envPath);
  const result = validateProdEnv(env, {
    allowReviewedFinancialFeatures: process.argv.includes('--allow-reviewed-financial-features'),
  });
  if (!result.ok) {
    console.error(`Production environment check failed (${result.failures.length} issue(s)).`);
    for (const item of result.failures) console.error(` - ${item}`);
    for (const item of result.warnings) console.error(` - WARNING: ${item}`);
    process.exit(1);
  }
  console.log('Production environment check passed.');
  for (const item of result.warnings) console.warn(`WARNING: ${item}`);
}
