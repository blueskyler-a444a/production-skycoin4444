import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));

test('CI uses the integrity-pinned pnpm release from package.json only', () => {
  assert.match(packageJson.packageManager, /^pnpm@10\.4\.1\+sha512\./);
  assert.match(workflow, /uses: pnpm\/action-setup@v4/);
  assert.match(workflow, /run_install: false/);
  assert.doesNotMatch(workflow, /version: 10\.4\.1/);
});

test('CI caches pnpm using the committed lockfile as its key', () => {
  assert.match(workflow, /cache: pnpm/);
  assert.match(workflow, /cache-dependency-path: pnpm-lock\.yaml/);
});

test('CI refuses lockfile drift and runs tests, typecheck, and production build', () => {
  assert.match(workflow, /pnpm install --frozen-lockfile/);
  assert.match(workflow, /pnpm release:gate:test/);
  assert.match(workflow, /pnpm test:static/);
  assert.match(workflow, /pnpm test/);
  assert.match(workflow, /pnpm check/);
  assert.match(workflow, /pnpm lint/);
  assert.match(workflow, /pnpm build/);
  assert.match(workflow, /pnpm bundle:budget/);
  assert.match(workflow, /gitleaks detect --source \. --redact --no-banner --config \.gitleaks\.toml/);
  assert.match(workflow, /fetch-depth: 0/);
  assert.match(workflow, /pnpm test:e2e:smoke/);
  assert.match(workflow, /pnpm test:db/);
});

test('CI provisions MariaDB, a generated session secret, and migrations before application tests', () => {
  assert.match(workflow, /image: mariadb:10\.11/);
  assert.match(workflow, /MARIADB_DATABASE: skycoin4444/);
  assert.match(workflow, /DATABASE_URL: mysql:\/\/skycoin:ci-skycoin-db@127\.0\.0\.1:3306\/skycoin4444/);
  assert.match(workflow, /openssl rand -hex 32/);
  assert.match(workflow, /pnpm db:migrate/);
  assert.match(workflow, /ENABLE_FINANCIAL_FEATURES: "false"/);
  assert.match(workflow, /PGP_REGISTRATION_ENABLED: "false"/);
  const migrateAt = workflow.indexOf('pnpm db:migrate');
  const testAt = workflow.indexOf('pnpm test\n');
  assert.ok(migrateAt > 0 && testAt > migrateAt);
});
