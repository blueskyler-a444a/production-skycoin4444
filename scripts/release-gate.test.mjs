import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const gatePath = resolve('scripts/release-gate.mjs');
const env = [
  'NODE_ENV=production',
  'DATABASE_URL=mysql://app:strong-secret@localhost:3306/app',
  `JWT_SECRET=${'x'.repeat(64)}`,
  'VITE_APP_ID=staging-app',
  'VITE_OAUTH_PORTAL_URL=https://auth.example.test',
  'OAUTH_SERVER_URL=https://oauth.example.test',
  'PGP_REGISTRATION_ENABLED=false',
  'ENABLE_FINANCIAL_FEATURES=false',
].join('\n');
const pkg = {
  dependencies: { openpgp: '^6.2.2' },
  devDependencies: {},
  scripts: { build: 'vite build', check: 'tsc --noEmit', test: 'vitest run', lint: 'eslint . --max-warnings=0', preflight: 'node scripts/preflight.mjs', 'release:gate': 'node scripts/release-gate.mjs' },
};

function fixture({ includeLockEntry = true, pgpEnabled = false, includeEnv = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'skycoin-release-gate-'));
  mkdirSync(join(dir, 'scripts'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
  writeFileSync(join(dir, 'scripts', 'release-gate.mjs'), '');
  const lockEntry = includeLockEntry ? "      openpgp:\n        specifier: ^6.2.2\n        version: 6.2.2\n" : '';
  writeFileSync(join(dir, 'pnpm-lock.yaml'), `lockfileVersion: '9.0'\n\nimporters:\n\n  .:\n${lockEntry}\npackages:\n`);
  writeFileSync(join(dir, '.env.example'), 'PGP_REGISTRATION_ENABLED=false\nENABLE_FINANCIAL_FEATURES=false\nJWT_SECRET=replace-with-secret\n');
  if (includeEnv) writeFileSync(join(dir, '.env'), env.replace('PGP_REGISTRATION_ENABLED=false', `PGP_REGISTRATION_ENABLED=${pgpEnabled ? 'true' : 'false'}`));
  return dir;
}

function runGate(dir) {
  return spawnSync(process.execPath, [gatePath], { cwd: dir, encoding: 'utf8' });
}

test('passes complete safe staging configuration and a matching lockfile', () => {
  const dir = fixture();
  try {
    const result = runGate(dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('blocks dependencies missing from the lockfile importer', () => {
  const dir = fixture({ includeLockEntry: false });
  try {
    const result = runGate(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /openpgp.*missing from pnpm-lock\.yaml importer/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('blocks dependency range drift even when a lockfile entry exists', () => {
  const dir = fixture();
  try {
    const lockPath = join(dir, 'pnpm-lock.yaml');
    writeFileSync(lockPath, readFileSync(lockPath, 'utf8').replace('specifier: ^6.2.2', 'specifier: ^6.1.0'));
    const result = runGate(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /openpgp range mismatch/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('blocks PGP registration before security readiness', () => {
  const dir = fixture({ pgpEnabled: true });
  try {
    const result = runGate(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /PGP_REGISTRATION_ENABLED must remain false/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('blocks when staging environment secrets are not configured', () => {
  const dir = fixture({ includeEnv: false });
  try {
    const result = runGate(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\.env is missing/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
