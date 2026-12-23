import { existsSync, readFileSync } from 'node:fs';
import { parseEnvText, isPlaceholder, isValidHttpsUrl, isValidMysqlUrl } from './env-utils.mjs';

const failures = [];
const warnings = [];
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null);

const packageText = read('package.json');
const lockText = read('pnpm-lock.yaml');
const exampleText = read('.env.example');
const envText = read('.env');

if (!packageText) failures.push('package.json is missing');
if (!lockText) failures.push('pnpm-lock.yaml is missing');
if (!exampleText) failures.push('.env.example is missing');

let pkg;
try {
  pkg = packageText ? JSON.parse(packageText) : null;
} catch {
  failures.push('package.json is not valid JSON');
}

if (pkg) {
  for (const script of ['build', 'check', 'test', 'lint', 'preflight', 'release:gate']) {
    if (!pkg.scripts?.[script]) failures.push(`required package script is missing: ${script}`);
  }

  // Check direct dependency declarations against the lockfile importer without
  // attempting to resolve packages or silently fabricating lockfile entries.
  if (lockText) {
    const importer = lockText.match(/^ {2}\.:\n([\s\S]*?)(?=^packages:)/m)?.[1] ?? '';
    for (const [section, deps] of Object.entries({
      dependencies: pkg.dependencies ?? {},
      devDependencies: pkg.devDependencies ?? {},
    })) {
      for (const [name, declaredRange] of Object.entries(deps)) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const entry = new RegExp(`^      (?:'${escaped}'|"${escaped}"|${escaped}):\\n        specifier: ([^\\n]+)`, 'm');
        const match = importer.match(entry);
        if (!match) {
          failures.push(`${section}.${name} is declared in package.json but missing from pnpm-lock.yaml importer`);
        } else if (match[1].trim() !== String(declaredRange)) {
          failures.push(`${section}.${name} range mismatch: package.json declares ${declaredRange}, lockfile records ${match[1].trim()}`);
        }
      }
    }
  }
}

if (exampleText) {
  const example = parseEnvText(exampleText);
  if (example.PGP_REGISTRATION_ENABLED !== 'false') failures.push('.env.example must keep PGP_REGISTRATION_ENABLED=false');
  if (example.ENABLE_FINANCIAL_FEATURES !== 'false') failures.push('.env.example must keep ENABLE_FINANCIAL_FEATURES=false');
  if (isPlaceholder(example.JWT_SECRET)) {
    warnings.push('.env.example contains a placeholder JWT_SECRET, as expected for a template');
  }
}

if (!envText) {
  failures.push('.env is missing; copy .env.example and configure staging secrets outside version control');
} else {
  const env = parseEnvText(envText);

  const required = ['DATABASE_URL', 'JWT_SECRET', 'VITE_APP_ID', 'VITE_OAUTH_PORTAL_URL', 'OAUTH_SERVER_URL'];
  for (const key of required) {
    const value = env[key]?.trim();
    if (!value || isPlaceholder(value)) failures.push(`${key} is missing or a placeholder`);
  }

  if (env.NODE_ENV !== 'production') warnings.push('NODE_ENV is not production; this gate is suitable for staging rehearsal, not final production sign-off.');
  if ((env.JWT_SECRET || '').length < 48) failures.push('JWT_SECRET must contain at least 48 characters');
  if (env.PGP_REGISTRATION_ENABLED !== 'false') failures.push('PGP_REGISTRATION_ENABLED must remain false until proof-of-possession, browser signing, recovery, and independent review pass');
  if (env.ENABLE_FINANCIAL_FEATURES !== 'false') failures.push('ENABLE_FINANCIAL_FEATURES must remain false until legal, security, and operational approvals are documented');

  for (const key of ['VITE_OAUTH_PORTAL_URL', 'OAUTH_SERVER_URL']) {
    if (!env[key]) continue;
    if (!isValidHttpsUrl(env[key])) failures.push(`${key} must be a valid absolute HTTPS URL`);
  }

  if (env.DATABASE_URL) {
    if (!isValidMysqlUrl(env.DATABASE_URL)) failures.push('DATABASE_URL must be a valid MySQL URL with a non-placeholder password');
  }
}

if (failures.length) {
  console.error(`RELEASE GATE BLOCKED (${failures.length} issue(s))`);
  for (const item of failures) console.error(` - ${item}`);
  for (const item of warnings) console.error(` - WARNING: ${item}`);
  process.exit(1);
}

console.log('Static and environment configuration checks passed.');
console.log('This gate does not test connectivity, migrations, application behavior, security, compliance, or certify production readiness.');
for (const item of warnings) console.warn(`WARNING: ${item}`);
