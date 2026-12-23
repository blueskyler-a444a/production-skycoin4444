import { existsSync, readFileSync } from 'node:fs';
import { parseEnvText, isPlaceholder, isValidHttpsUrl, isValidMysqlUrl } from './env-utils.mjs';

const envPath = '.env';
if (!existsSync(envPath)) {
  console.error('Missing .env. Copy .env.example to .env and fill in the required values.');
  process.exit(1);
}

const env = parseEnvText(readFileSync(envPath, 'utf8'));
const failures = [];
const warnings = [];
const required = ['DATABASE_URL', 'JWT_SECRET', 'VITE_APP_ID', 'VITE_OAUTH_PORTAL_URL', 'OAUTH_SERVER_URL'];
for (const key of required) {
  if (!env[key]?.trim() || isPlaceholder(env[key])) failures.push(`${key} is missing or a placeholder`);
}
if ((env.JWT_SECRET ?? '').length < 48) failures.push('JWT_SECRET must contain at least 48 characters');
if (env.PGP_REGISTRATION_ENABLED !== 'false') failures.push('PGP_REGISTRATION_ENABLED must be false until proof-of-possession enrollment and independent review are complete');
if (env.ENABLE_FINANCIAL_FEATURES !== 'false') failures.push('ENABLE_FINANCIAL_FEATURES must be false until legal, security, and operational approvals are documented');

for (const key of ['VITE_OAUTH_PORTAL_URL', 'OAUTH_SERVER_URL']) {
  if (!env[key]) continue;
  if (!isValidHttpsUrl(env[key])) failures.push(`${key} must be a valid absolute HTTPS URL`);
}
if (env.DATABASE_URL) {
  if (!isValidMysqlUrl(env.DATABASE_URL)) failures.push('DATABASE_URL must be a valid MySQL URL with a non-placeholder password');
}
if (env.NODE_ENV !== 'production') warnings.push('NODE_ENV is not production; this is a staging/development preflight, not production sign-off.');
for (const key of ['PUBLIC_URL', 'CANONICAL_ORIGIN', 'VITE_PUBLIC_URL', 'STAGING_ORIGIN']) {
  if (!env[key]) continue;
  if (!isValidHttpsUrl(env[key])) failures.push(`${key} must be a valid absolute HTTPS URL`);
}
if (env.NODE_ENV === 'production' && !env.PUBLIC_URL && !env.CANONICAL_ORIGIN) {
  warnings.push('PUBLIC_URL or CANONICAL_ORIGIN is unset; cookies, CORS, and OAuth callbacks will use the request host.');
}

if (failures.length) {
  console.error(`Preflight failed (${failures.length} issue(s)).`);
  for (const item of failures) console.error(` - ${item}`);
  for (const item of warnings) console.error(` - WARNING: ${item}`);
  process.exit(1);
}
console.log('Configuration preflight passed.');
console.log('This does not verify live service connectivity, migrations, OAuth callbacks, application behavior, security, compliance, or production readiness.');
for (const item of warnings) console.warn(`WARNING: ${item}`);
