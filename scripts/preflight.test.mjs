import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const preflightPath = resolve('scripts/preflight.mjs');
const validEnv = [
  'NODE_ENV=production',
  'DATABASE_URL=mysql://app:strong-secret@localhost:3306/app',
  `JWT_SECRET=${'s'.repeat(64)}`,
  'VITE_APP_ID=staging-app',
  'VITE_OAUTH_PORTAL_URL=https://auth.example.test',
  'OAUTH_SERVER_URL=https://oauth.example.test',
  'PGP_REGISTRATION_ENABLED=false',
  'ENABLE_FINANCIAL_FEATURES=false',
].join('\n');

function runPreflight(contents) {
  const dir = mkdtempSync(join(tmpdir(), 'skycoin-preflight-'));
  try {
    if (contents !== null) writeFileSync(join(dir, '.env'), contents);
    return spawnSync(process.execPath, [preflightPath], { cwd: dir, encoding: 'utf8' });
  } finally {
    // Capture result before cleanup; child process is synchronous.
    rmSync(dir, { recursive: true, force: true });
  }
}

test('accepts valid production-shaped configuration with risky features disabled', () => {
  const result = runPreflight(validEnv);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('blocks PGP enrollment and financial features when enabled', () => {
  const result = runPreflight(validEnv.replace('PGP_REGISTRATION_ENABLED=false', 'PGP_REGISTRATION_ENABLED=true').replace('ENABLE_FINANCIAL_FEATURES=false', 'ENABLE_FINANCIAL_FEATURES=true'));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /PGP_REGISTRATION_ENABLED must be false/);
  assert.match(result.stderr, /ENABLE_FINANCIAL_FEATURES must be false/);
});

test('blocks short secrets and insecure leftover OAuth URLs when they are set', () => {
  const result = runPreflight(validEnv.replace(`JWT_SECRET=${'s'.repeat(64)}`, 'JWT_SECRET=short').replace('https://auth.example.test', 'http://auth.example.test'));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JWT_SECRET must contain at least 48 characters/);
  assert.match(result.stderr, /VITE_OAUTH_PORTAL_URL must be a valid absolute HTTPS URL/);
});

test('accepts configuration without legacy OAuth variables', () => {
  const withoutOauth = validEnv
    .split('\n')
    .filter(line => !line.startsWith('VITE_OAUTH_PORTAL_URL=') && !line.startsWith('OAUTH_SERVER_URL=') && !line.startsWith('VITE_APP_ID='))
    .join('\n');
  const result = runPreflight(withoutOauth);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('blocks when the environment file is absent', () => {
  const result = runPreflight(null);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Missing \.env/);
});

test('blocks an insecure canonical origin when one is configured', () => {
  const result = runPreflight(`${validEnv}\nPUBLIC_URL=http://skycoin4444.com\nCANONICAL_ORIGIN=https://skycoin4444.com`);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /PUBLIC_URL must be a valid absolute HTTPS URL/);
});
