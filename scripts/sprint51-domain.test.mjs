import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const caddy = read('deploy/caddy/Caddyfile');
const staging = read('deploy/caddy/Caddyfile.staging');
const dockerfile = read('Dockerfile');
const compose = read('docker-compose.prod.yml');
const deploy = read('deploy.sh');
const envExample = read('.env.example');
const prodExample = read('.env.production.example');
const stagingExample = read('.env.staging.example');
const index = read('server/_core/index.ts');
const oauth = read('server/_core/oauth.ts');
const clientConst = read('client/src/const.ts');

test('production Caddyfile serves the apex host and reverse-proxies the app', () => {
  assert.match(caddy, /skycoin4444\.com \{/);
  assert.match(caddy, /reverse_proxy app:3000/);
  assert.match(caddy, /Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"/);
  assert.match(caddy, /X-Content-Type-Options "nosniff"/);
  assert.match(caddy, /X-Frame-Options "DENY"/);
  assert.match(caddy, /encode gzip/);
});

test('production Caddyfile permanently redirects www and alias domains', () => {
  assert.match(caddy, /www\.skycoin4444\.com \{/);
  assert.match(caddy, /redir https:\/\/skycoin4444\.com\{uri\} 301/);
  for (const host of [
    'skycoin4444.net',
    'www.skycoin4444.net',
    'skycoin4444.info',
    'www.skycoin4444.info',
    'skycoin4444.store',
    'www.skycoin4444.store',
  ]) {
    assert.match(caddy, new RegExp(host.replaceAll('.', '\\.')));
  }
});

test('staging Caddyfile serves only the staging host', () => {
  assert.match(staging, /staging\.skycoin4444\.com \{/);
  assert.match(staging, /reverse_proxy app:3000/);
  assert.match(staging, /Strict-Transport-Security/);
  assert.doesNotMatch(staging, /skycoin4444\.net/);
  assert.doesNotMatch(staging, /redir https:\/\/skycoin4444\.com/);
});

test('Dockerfile is frozen, non-root, and healthchecked', () => {
  assert.match(dockerfile, /pnpm install --frozen-lockfile/);
  assert.match(dockerfile, /pnpm install --frozen-lockfile --prod/);
  assert.match(dockerfile, /USER appuser/);
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(dockerfile, /\/api\/ready/);
  assert.equal(existsSync(new URL('../.dockerignore', import.meta.url)), true);
});

test('production compose keeps the app private and Caddy public', () => {
  assert.match(compose, /caddy:2\.10-alpine/);
  assert.match(compose, /"80:80"/);
  assert.match(compose, /"443:443"/);
  assert.match(compose, /TRUST_PROXY: "1"/);
  assert.match(compose, /PUBLIC_URL:/);
  assert.match(compose, /CANONICAL_ORIGIN:/);
  assert.match(compose, /ENABLE_FINANCIAL_FEATURES: "false"/);
  assert.match(compose, /PGP_REGISTRATION_ENABLED: "false"/);
  assert.doesNotMatch(compose, /"3000:3000"/);
  assert.doesNotMatch(compose, /"3306:3306"/);
});

test('legacy Manus deploy path is retired', () => {
  assert.doesNotMatch(deploy, /api\.manus\.im/);
  assert.doesNotMatch(deploy, /git push/);
  assert.doesNotMatch(deploy, /git commit/);
  assert.match(deploy, /GO_LIVE_RUNBOOK\.md/);
  assert.match(deploy, /Refusing automatic deployment/);
});

test('domain env templates keep financial and PGP gates closed', () => {
  for (const text of [envExample, prodExample, stagingExample]) {
    assert.match(text, /ENABLE_FINANCIAL_FEATURES=false/);
    assert.match(text, /PGP_REGISTRATION_ENABLED=false/);
  }
  assert.match(prodExample, /PUBLIC_URL=https:\/\/skycoin4444\.com/);
  assert.match(prodExample, /CANONICAL_ORIGIN=https:\/\/skycoin4444\.com/);
  assert.match(stagingExample, /PUBLIC_URL=https:\/\/staging\.skycoin4444\.com/);
  assert.match(stagingExample, /CADDYFILE=Caddyfile\.staging/);
});

test('server and client wire canonical origin for listen, CORS, and PGP login', () => {
  assert.match(index, /canonicalHostRedirect/);
  assert.match(index, /corsAllowlist/);
  assert.match(index, /server\.listen\(preferredPort, "0\.0\.0\.0"/);
  assert.match(index, /await import\("\.\/vite\.ts"\)/);
  assert.doesNotMatch(index, /from "\.\/vite"/);
  assert.match(oauth, /status\(410\)/);
  assert.match(oauth, /pgp-signed-challenge/);
  assert.match(oauth, /PGP key signed-challenge authentication only/);
  assert.match(clientConst, /LOGIN_PATH = "\/login"/);
});

test('managed host templates stay unpublished and fail closed', () => {
  const fly = read('fly.toml');
  const render = read('render.yaml');
  const railway = read('railway.toml');
  assert.match(fly, /ENABLE_FINANCIAL_FEATURES = "false"/);
  assert.match(fly, /internal_port = 3000/);
  assert.match(render, /healthCheckPath: \/api\/health/);
  assert.match(railway, /healthcheckPath = "\/api\/ready"/);
  assert.match(railway, /startCommand = "node dist\/index.js"/);
});

test('Caddyfile syntax validates when the caddy binary is available', { skip: spawnSync('caddy', ['version'], { encoding: 'utf8' }).status !== 0 }, () => {
  for (const file of ['deploy/caddy/Caddyfile', 'deploy/caddy/Caddyfile.staging']) {
    const result = spawnSync('caddy', ['validate', '--config', file, '--adapter', 'caddyfile'], {
      encoding: 'utf8',
      env: { ...process.env, CADDY_ACME_EMAIL: 'ops@skycoin4444.com' },
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  }
});
