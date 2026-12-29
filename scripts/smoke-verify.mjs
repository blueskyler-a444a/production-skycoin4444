#!/usr/bin/env node
/**
 * Read-only local smoke verification.
 * Does not change DNS, Railway, Cloudflare, secrets, or feature flags.
 */
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const base = process.env.SMOKE_BASE_URL || process.env.SPRINT64_BASE_URL || process.env.SPRINT63_BASE_URL || process.env.SPRINT62_BASE_URL || process.env.SPRINT61_BASE_URL || process.env.SPRINT60_BASE_URL || process.env.SPRINT59_BASE_URL || process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || 'http://127.0.0.1:3000';
const failures = [];

function fail(message) {
  failures.push(message);
  console.error(`FAIL ${message}`);
}

function pass(message) {
  console.log(`PASS ${message}`);
}

async function get(path) {
  try {
    const response = await fetch(`${base}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(12_000),
    });
    const text = await response.text();
    return { response, text };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    fail(`${path} request failed or timed out: ${reason}`);
    return { response: { status: 0, headers: new Headers() }, text: '' };
  }
}

function parseJson(label, result) {
  try {
    return JSON.parse(result.text);
  } catch {
    fail(`${label} did not return valid JSON (HTTP ${result.response.status})`);
    return {};
  }
}

function assertNoSecrets(label, text) {
  if (/DATABASE_URL|JWT_SECRET|S3_SECRET|AWS_SECRET|BEGIN (RSA |OPENSSH )?PRIVATE KEY|password=/i.test(text)) {
    fail(`${label} leaked a secret-like value`);
  }
}

const live = await get('/api/live');
const liveJson = parseJson('/api/live', live);
if (live.response.status !== 200 || liveJson.status !== 'live' || !liveJson.timestamp) {
  fail(`/api/live contract ${live.response.status} ${live.text}`);
} else {
  pass('/api/live');
}
assertNoSecrets('/api/live', live.text);
if ((live.response.headers.get('cache-control') || '') !== 'no-store') fail('/api/live missing Cache-Control: no-store');
if (JSON.stringify(Object.keys(liveJson).sort()) !== JSON.stringify(['status', 'timestamp'])) {
  fail(`/api/live unexpected keys ${Object.keys(liveJson).join(',')}`);
}

const ready = await get('/api/ready');
const readyJson = parseJson('/api/ready', ready);
if (ready.response.status !== 200 || readyJson.status !== 'ready' || readyJson.database !== 'healthy' || !readyJson.timestamp) {
  fail(`/api/ready contract ${ready.response.status} ${ready.text}`);
} else {
  pass('/api/ready');
}
assertNoSecrets('/api/ready', ready.text);
if ((ready.response.headers.get('cache-control') || '') !== 'no-store') fail('/api/ready missing Cache-Control: no-store');

const health = await get('/api/health');
const healthJson = parseJson('/api/health', health);
if (health.response.status !== 200 || healthJson.financialFeaturesEnabled !== false || healthJson.pgpRegistrationEnabled !== false) {
  fail(`/api/health flags ${health.text}`);
} else {
  pass('/api/health flags stay disabled');
}
assertNoSecrets('/api/health', health.text);
if ((health.response.headers.get('cache-control') || '') !== 'no-store') fail('/api/health missing Cache-Control: no-store');

const runtime = await get('/api/runtime-config');
const runtimeJson = parseJson('/api/runtime-config', runtime);
if (runtime.response.status !== 200 || typeof runtimeJson.sentryEnabled !== 'boolean') {
  fail(`/api/runtime-config contract ${runtime.response.status} ${runtime.text}`);
} else {
  pass('/api/runtime-config');
}
assertNoSecrets('/api/runtime-config', runtime.text);
if ((runtime.response.headers.get('cache-control') || '') !== 'no-store') fail('/api/runtime-config missing Cache-Control: no-store');
if (runtimeJson.sentryEnabled === false && runtimeJson.sentryIngestOrigin !== null) {
  fail('/api/runtime-config reported a Sentry origin while disabled');
}
if (/sentry\.io\/[0-9]+|SENTRY_DSN=/.test(runtime.text)) fail('/api/runtime-config leaked a DSN');

const home = await get('/');
const csp = home.response.headers.get('content-security-policy') || '';
if (home.response.status !== 200 || !/default-src 'self'/.test(csp) || !/frame-ancestors 'none'/.test(csp)) {
  fail('CSP headers missing on /');
} else {
  pass('CSP headers');
}

for (const path of ['/dating', '/nsfw-feed', '/age-gate', '/sentiment', '/devops', '/situation-room', '/ai-brain', '/language-partners', '/practice-sessions', '/video-chat', '/webhooks', '/messaging', '/game/dice', '/chat', '/mining', '/signup', '/system-status', '/vesting', '/admin-orders', '/profitability', '/profile-wallet', '/school', '/crm', '/audit-log', '/agents', '/learning', '/economics', '/book', '/token', '/ai-trading', '/cross-chain', '/privacy', '/ghost-mode', '/retention', '/governance-wizard', '/create/drop', '/creator', '/charity-leaderboard', '/ai-persona-feed', '/2fa', '/ai-market-agents', '/blockchain-custody', '/tournament-bracket', '/settings', '/platform-map', '/free-will', '/global-ops', '/power-tools', '/referrals', '/compliance-center', '/ai-tools', '/arcade', '/citizen-passport', '/leaderboard', '/dashboard', '/earn', '/join', '/charity-analytics', '/analytics', '/trust-system', '/behavioral-intelligence', '/product-brain', '/home', '/login', '/whitepaper', '/videos', '/escrow', '/platform-status', '/decentralized-identity', '/trust-safety', '/ecosystem', '/hope-ai', '/admin-advanced', '/explore', '/life-command', '/guilds', '/charity', '/notification-intelligence', '/stories', '/vod-archive', '/create/live', '/streaming', '/about', '/economy', '/boards', '/marketplace', '/trading', '/trade-room', '/sky-school', '/gaming', '/gaming-for-charity', '/wallet', '/messages', '/social', '/video', '/status']) {
  const page = await get(path);
  const pageCsp = page.response.headers.get('content-security-policy') || '';
  if (page.response.status !== 200 || !/default-src 'self'/.test(pageCsp)) {
    fail(`${path} shell ${page.response.status}`);
  } else {
    pass(`${path} shell`);
  }
}

for (const file of [
  'founder-1-glasses.jpg',
  'founder-2-archway.jpg',
  'founder-3-garden.jpg',
  'founder-4-skyline.jpg',
  'founder-5-car.jpg',
]) {
  const media = await fetch(`${base}/media/${file}`);
  const type = media.headers.get('content-type') || '';
  if (media.status !== 200 || !/jpeg/.test(type)) fail(`/media/${file} ${media.status} ${type}`);
  else pass(`/media/${file}`);
}

const caddy = readFileSync(new URL('../deploy/caddy/Caddyfile', import.meta.url), 'utf8');
for (const rule of [
  'www.skycoin4444.com',
  'skycoin4444.net',
  'skycoin4444.info',
  'skycoin4444.store',
  'redir https://skycoin4444.com{uri} 301',
]) {
  if (!caddy.includes(rule)) fail(`Caddyfile missing ${rule}`);
}
pass('Caddy redirect rules present');

if (spawnSync('caddy', ['version'], { encoding: 'utf8' }).status === 0) {
  for (const file of ['deploy/caddy/Caddyfile', 'deploy/caddy/Caddyfile.staging']) {
    const result = spawnSync('caddy', ['validate', '--config', file, '--adapter', 'caddyfile'], {
      encoding: 'utf8',
      env: { ...process.env, CADDY_ACME_EMAIL: process.env.CADDY_ACME_EMAIL || 'ops@skycoin4444.com' },
    });
    if (result.status !== 0) fail(`caddy validate ${file}: ${result.stderr || result.stdout}`);
    else pass(`caddy validate ${file}`);
  }
}

if (failures.length) {
  console.error(`${failures.length} smoke check(s) failed`);
  process.exit(1);
}
console.log('smoke verification passed');
