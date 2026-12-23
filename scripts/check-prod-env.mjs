#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { parseEnvText, isPlaceholder, isValidHttpsUrl, isValidMysqlUrl } from './env-utils.mjs';

const PRODUCTION_ORIGIN = 'https://skycoin4444.com';
const STAGING_ORIGIN = 'https://staging.skycoin4444.com';

export const REQUIRED_GENERATED_SECRETS = [
  'JWT_SECRET',
  'DATABASE_URL',
];

export const RAILWAY_STAGING_REQUIRED = [
  'NODE_ENV',
  'PORT',
  'TRUST_PROXY',
  'DATABASE_URL',
  'JWT_SECRET',
  'PUBLIC_URL',
  'CANONICAL_ORIGIN',
  'ENABLE_FINANCIAL_FEATURES',
  'PGP_REGISTRATION_ENABLED',
];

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

function pgpFlag(env) {
  return env.PGP_REGISTRATION_ENABLED ?? env.ENABLE_PGP_REGISTRATION;
}

export function validateProdEnv(env, options = {}) {
  const failures = [];
  const warnings = [];
  const required = ['DATABASE_URL', 'JWT_SECRET', 'PUBLIC_URL', 'CANONICAL_ORIGIN'];
  for (const key of required) {
    if (!env[key]?.trim() || isPlaceholder(env[key])) failures.push(`${key} is missing or a placeholder`);
  }
  if (String(env.DATABASE_URL ?? '').includes('${{')) {
    failures.push('DATABASE_URL still contains an unresolved Railway reference');
  }
  if ((env.JWT_SECRET ?? '').length < 48) failures.push('JWT_SECRET must contain at least 48 characters');
  if (env.DATABASE_URL && !String(env.DATABASE_URL).includes('${{') && !isValidMysqlUrl(env.DATABASE_URL)) {
    failures.push('DATABASE_URL must be a valid MySQL URL with a non-placeholder password');
  }
  if (!env.REDIS_URL) {
    warnings.push('REDIS_URL is unset; cache stays in-process until Redis is provisioned');
  } else if (!isRedisUrl(env.REDIS_URL)) {
    failures.push('REDIS_URL must be a redis:// or rediss:// URL');
  }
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
  if (options.railwayStaging) {
    if (canonicalOrigin !== STAGING_ORIGIN) {
      failures.push('Railway staging CANONICAL_ORIGIN must be https://staging.skycoin4444.com');
    }
    if (env.PORT !== '3000') failures.push('Railway staging PORT must be 3000');
    if (env.TRUST_PROXY !== '1') failures.push('Railway staging TRUST_PROXY must be 1');
  }
  for (const key of ['DB_PASSWORD', 'DB_ROOT_PASSWORD', 'MYSQLPASSWORD', 'MYSQL_ROOT_PASSWORD']) {
    if (!env[key]) continue;
    if (isPlaceholder(env[key]) || /^(password|skycoin|changeme|admin)$/i.test(env[key])) {
      failures.push(`${key} is a default or placeholder password`);
    }
  }
  if (pgpFlag(env) !== 'false') {
    failures.push('PGP registration must stay false. Set PGP_REGISTRATION_ENABLED=false and, on Railway, ENABLE_PGP_REGISTRATION=false');
  }
  if (env.ENABLE_PGP_REGISTRATION && env.PGP_REGISTRATION_ENABLED && env.ENABLE_PGP_REGISTRATION !== env.PGP_REGISTRATION_ENABLED) {
    failures.push('ENABLE_PGP_REGISTRATION and PGP_REGISTRATION_ENABLED must match');
  }
  if (env.ENABLE_FINANCIAL_FEATURES !== 'false') {
    if (options.allowReviewedFinancialFeatures && env.FINANCIAL_FEATURES_REVIEW_ACK === 'reviewed') {
      warnings.push('ENABLE_FINANCIAL_FEATURES is true after an explicit review acknowledgement');
    } else {
      failures.push('ENABLE_FINANCIAL_FEATURES must be false unless an independent review acknowledgement is present');
    }
  }
  const s3Bucket = env.S3_BUCKET || env.R2_BUCKET;
  const s3Access = env.S3_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID || env.R2_ACCESS_KEY_ID;
  const s3Secret = env.S3_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY || env.R2_SECRET_ACCESS_KEY;
  const s3Region = env.S3_REGION || env.AWS_REGION || env.R2_REGION;
  const s3Endpoint = env.S3_ENDPOINT || env.R2_ENDPOINT;
  const s3Parts = [s3Bucket, s3Access, s3Secret, s3Region, s3Endpoint].filter((value) => String(value ?? '').trim());
  const s3Complete = Boolean(s3Bucket && s3Access && s3Secret && (s3Region || s3Endpoint));
  if (s3Parts.length > 0 && !s3Complete) {
    failures.push('S3-compatible storage is only partly configured. Set S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, and S3_REGION or S3_ENDPOINT together');
  } else if (s3Complete) {
    warnings.push('S3-compatible object storage is configured; keep access keys only in the host environment');
  } else if (!(env.BUILT_IN_FORGE_API_URL && env.BUILT_IN_FORGE_API_KEY)) {
    warnings.push('Object storage is unset. Public pages use bundled /media placeholders; uploads stay disabled');
  }
  for (const key of ['SENTRY_DSN', 'VITE_SENTRY_DSN']) {
    const value = String(env[key] ?? '').trim();
    if (!value) continue;
    try {
      const url = new URL(value);
      const projectId = url.pathname.split('/').filter(Boolean).at(-1) ?? '';
      const localHttp = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !localHttp) || !url.username || url.password || !/^\d+$/.test(projectId) || url.search || url.hash) {
        failures.push(`${key} must be a valid Sentry DSN or left blank`);
      }
    } catch {
      failures.push(`${key} must be a valid Sentry DSN or left blank`);
    }
  }
  if (!String(env.SENTRY_DSN ?? '').trim() && !String(env.VITE_SENTRY_DSN ?? '').trim()) {
    warnings.push('SENTRY_DSN is unset; server and browser error tracking stay disabled');
  }
  if (env.NODE_ENV && env.NODE_ENV !== 'production') {
    warnings.push('NODE_ENV is not production');
  }
  if (!env.JWT_SECRET || isPlaceholder(env.JWT_SECRET)) {
    warnings.push('Generate JWT_SECRET with bash scripts/generate-secret.sh and store it only in the host environment');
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
  if (process.argv.includes('--list-required-secrets')) {
    console.log('Generate these on the host. Do not commit the values:');
    for (const key of REQUIRED_GENERATED_SECRETS) console.log(` - ${key}`);
    console.log('Railway staging also needs:');
    for (const key of RAILWAY_STAGING_REQUIRED) console.log(` - ${key}`);
    console.log('Optional: REDIS_URL, VITE_APP_ID, VITE_OAUTH_PORTAL_URL, OAUTH_SERVER_URL');
    console.log('Optional error tracking: SENTRY_DSN, VITE_SENTRY_DSN, SENTRY_ENVIRONMENT');
    console.log('Optional object storage: S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_ENDPOINT, S3_FORCE_PATH_STYLE');
    console.log('Cloudflare R2 aliases: R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT, R2_REGION');
    console.log('Forge fallback: BUILT_IN_FORGE_API_URL, BUILT_IN_FORGE_API_KEY');
    process.exit(0);
  }
  const fileFlag = process.argv.indexOf('--file');
  const envPath = fileFlag >= 0 ? process.argv[fileFlag + 1] : (process.env.ENV_FILE || '.env.production');
  const env = process.argv.includes('--from-env')
    ? { ...(existsSync(envPath) ? readEnvFile(envPath) : {}), ...process.env }
    : readEnvFile(envPath);
  const result = validateProdEnv(env, {
    allowReviewedFinancialFeatures: process.argv.includes('--allow-reviewed-financial-features'),
    railwayStaging: process.argv.includes('--railway-staging'),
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
