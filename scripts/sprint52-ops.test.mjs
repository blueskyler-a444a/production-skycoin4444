import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('header no longer stacks quick launch and global market strips', () => {
  const app = read('client/src/App.tsx');
  const nav = read('client/src/components/Navigation.tsx');
  assert.doesNotMatch(app, /<QuickLaunchBar \/>/);
  assert.doesNotMatch(app, /<PriceTicker \/>/);
  assert.match(app, /<MarketDataNotice \/>/);
  assert.match(nav, /Open explore destinations/);
  assert.match(nav, /QUICK_GROUPS/);
});

test('market data notice stays limited to market pages', () => {
  const notice = read('client/src/components/MarketDataNotice.tsx');
  assert.match(notice, /\/crypto-hub/);
  assert.match(notice, /\/wallet/);
  assert.doesNotMatch(notice, /\/about/);
});

test('liveness and readiness endpoints exist', () => {
  const index = read('server/_core/index.ts');
  assert.match(index, /\/api\/live/);
  assert.match(index, /\/api\/ready/);
  assert.match(index, /ready\.database_unavailable/);
});

test('encrypted backup drill and secret helper stay non-destructive', () => {
  const drill = read('scripts/encrypted-backup-drill.sh');
  const helper = read('scripts/encrypted-backup.mjs');
  const secret = read('scripts/generate-secret.sh');
  assert.match(drill, /encrypted_restore_drill/);
  assert.match(drill, /Never drops or overwrites the source database/);
  assert.match(helper, /aes-256-gcm/);
  assert.match(secret, /openssl rand -hex 32/);
  assert.doesNotMatch(secret, /> \.env/);
});

test('monitoring rules and runbook cover staging probes', () => {
  assert.equal(existsSync(new URL('../deploy/monitoring/prometheus.yml', import.meta.url)), true);
  assert.equal(existsSync(new URL('../deploy/monitoring/alerts.yml', import.meta.url)), true);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /\/api\/live/);
  assert.match(runbook, /\/api\/ready/);
  assert.match(runbook, /encrypted-backup-drill/);
  assert.match(read('deploy/monitoring/README.md'), /\/api\/ready/);
});

test('Caddy staging and production configs still validate', { skip: spawnSync('caddy', ['version'], { encoding: 'utf8' }).status !== 0 }, () => {
  for (const file of ['deploy/caddy/Caddyfile', 'deploy/caddy/Caddyfile.staging']) {
    const result = spawnSync('caddy', ['validate', '--config', file, '--adapter', 'caddyfile'], {
      encoding: 'utf8',
      env: { ...process.env, CADDY_ACME_EMAIL: 'ops@skycoin4444.com' },
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }
});
