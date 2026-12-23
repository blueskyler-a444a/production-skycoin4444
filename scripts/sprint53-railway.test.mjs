import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Railway template binds readiness, restart policy, and Dockerfile builder', () => {
  const railway = read('railway.toml');
  assert.match(railway, /builder = "DOCKERFILE"/);
  assert.match(railway, /healthcheckPath = "\/api\/ready"/);
  assert.match(railway, /restartPolicyType = "ON_FAILURE"/);
  assert.match(railway, /startCommand = "node dist\/index.js"/);
});

test('production image can migrate without drizzle-kit and probes readiness', () => {
  const dockerfile = read('Dockerfile');
  const migrate = read('server/_core/migrate.ts');
  const index = read('server/_core/index.ts');
  assert.match(dockerfile, /COPY --from=build --chown=appuser:appuser \/app\/drizzle \.\/drizzle/);
  assert.match(dockerfile, /\/api\/ready/);
  assert.match(migrate, /migrate\(db, \{ migrationsFolder \}\)/);
  assert.match(index, /server\.listen\(preferredPort, "0\.0\.0\.0"/);
  assert.match(index, /SIGTERM/);
  assert.match(index, /SIGINT/);
  assert.match(index, /closeIdleConnections/);
});

test('Railway staging env template keeps financial and PGP gates closed', () => {
  const example = read('.env.railway.staging.example');
  assert.match(example, /PUBLIC_URL=https:\/\/staging\.skycoin4444\.com/);
  assert.match(example, /CANONICAL_ORIGIN=https:\/\/staging\.skycoin4444\.com/);
  assert.match(example, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(example, /PGP_REGISTRATION_ENABLED=false/);
  assert.match(example, /ENABLE_PGP_REGISTRATION=false/);
  assert.match(example, /PORT=3000/);
  assert.doesNotMatch(example, /JWT_SECRET=.+/);
});

test('runbook includes Railway first boot, rollback, and staging checklist', () => {
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /Railway staging first boot/);
  assert.match(runbook, /node dist\/migrate\.js/);
  assert.match(runbook, /Railway Staging Verification Checklist/);
  assert.match(runbook, /MySQL 9/);
});

test('monitoring templates cover TLS, latency, and staging HTTPS probes', () => {
  const prometheus = read('deploy/monitoring/prometheus.yml');
  const alerts = read('deploy/monitoring/alerts.yml');
  const blackbox = read('deploy/monitoring/blackbox.yml');
  const readme = read('deploy/monitoring/README.md');
  assert.match(prometheus, /https:\/\/staging\.skycoin4444\.com\/api\/live/);
  assert.match(prometheus, /https:\/\/staging\.skycoin4444\.com\/api\/ready/);
  assert.match(alerts, /SkycoinProbeSlow/);
  assert.match(alerts, /SkycoinTlsExpiring/);
  assert.match(blackbox, /https_2xx/);
  assert.match(readme, /Wire an external uptime monitor/);
});

test('accessibility polish keeps skip link, zoom, and labeled search', () => {
  const html = read('client/index.html');
  const explore = read('client/src/pages/Explore.tsx');
  const nav = read('client/src/components/Navigation.tsx');
  assert.match(html, /Skip to main content/);
  assert.doesNotMatch(html, /maximum-scale=1/);
  assert.match(explore, /aria-label="Search categories, creators, and topics"/);
  assert.match(nav, /aria-label="SKYCOIN4444 home"/);
  assert.match(nav, /aria-expanded=\{activeMenu === group.label\}/);
  assert.match(nav, /asChild/);
  assert.doesNotMatch(nav, /<Link href=\{PRIMARY_CTA\.href\}>\s*<Button/);
  const theme = read('client/src/components/ThemeSwitcher.tsx');
  assert.match(theme, /aria-label=\{`\$\{th\.label\} theme`\}/);
  assert.match(theme, /aria-pressed=\{currentTheme === th\.id\}/);
});

test('required secret helper lists names without printing values', () => {
  const result = spawnSync(process.execPath, ['scripts/check-prod-env.mjs', '--list-required-secrets'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /JWT_SECRET/);
  assert.match(result.stdout, /DATABASE_URL/);
  assert.doesNotMatch(result.stdout, /replace-with|[A-Fa-f0-9]{48,}/);
});

test('runtime migrator and monitoring files exist', () => {
  assert.equal(existsSync(new URL('../server/_core/migrate.ts', import.meta.url)), true);
  assert.equal(existsSync(new URL('../deploy/monitoring/blackbox.yml', import.meta.url)), true);
});
