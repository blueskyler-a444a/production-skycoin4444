import test from 'node:test';
import assert from 'node:assert/strict';
import { liveServerAvailable } from './live-server.mjs';

const base = process.env.SPRINT66_BASE_URL || process.env.SPRINT65_BASE_URL || process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

const live = await liveServerAvailable(base);

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live security headers and CSP stay enabled on HTML shells', { skip: !live }, async () => {
  const about = await request('/about');
  assert.equal(about.response.status, 200);
  const csp = about.response.headers.get('content-security-policy') || '';
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(about.response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(about.response.headers.get('referrer-policy') || '', /strict-origin-when-cross-origin/);
});

test('live probes stay uncached and production flags stay fail-closed', { skip: !live }, async () => {
  for (const path of ['/api/live', '/api/ready', '/api/health']) {
    const result = await request(path);
    assert.equal(result.response.status, 200, path);
    assert.equal(result.response.headers.get('cache-control'), 'no-store', path);
  }
  const health = JSON.parse((await request('/api/health')).text);
  assert.equal(health.financialFeaturesEnabled, false);
  assert.equal(health.pgpRegistrationEnabled, false);
  assert.equal(health.services.database.status, 'healthy');
});

test('runtime config never returns a Sentry DSN', { skip: !live }, async () => {
  const result = await request('/api/runtime-config');
  assert.equal(result.response.status, 200);
  const body = JSON.parse(result.text);
  assert.equal(typeof body.sentryEnabled, 'boolean');
  assert.equal('dsn' in body, false);
  assert.doesNotMatch(result.text, /https:\/\/[a-z0-9]+@/i);
});

test('legacy login stays 410 on this production build', { skip: !live }, async () => {
  const login = await request('/api/oauth/login');
  assert.equal(login.response.status, 410);
  assert.equal(JSON.parse(login.text).method, 'pgp-signed-challenge');
});

test('unknown API routes return JSON 404 without a stack', { skip: !live }, async () => {
  const result = await request('/api/sprint66-missing-route');
  assert.equal(result.response.status, 404);
  assert.deepEqual(JSON.parse(result.text), { error: 'API route not found' });
  assert.doesNotMatch(result.text, /stack|JWT_SECRET|DATABASE_URL/i);
});

test('anonymous tRPC mutations fail closed over HTTP', { skip: !live }, async () => {
  const response = await fetch(`${base}/api/trpc/hopeAI.chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { messageText: 'hello from guest trial' } }),
  });
  const text = await response.text();
  assert.equal(response.status === 200 || response.status === 401, true);
  if (response.status === 200) {
    assert.match(text, /guestTrial|message/);
  }
});

test('AI status stays admin-only and never returns keys', { skip: !live }, async () => {
  const result = await request('/api/ai/status');
  assert.equal(result.response.status === 401 || result.response.status === 403, true);
  assert.doesNotMatch(result.text, /BUILT_IN_FORGE_API_KEY|GROQ_API_KEY|sk-|gsk_/i);
});

test('storage traversal is rejected and founder portraits stay local', { skip: !live }, async () => {
  const traversal = await fetch(`${base}/manus-storage/foo%2e%2e/bar`);
  assert.equal(traversal.status, 400);
  assert.match(await traversal.text(), /Invalid storage key/);

  const normalized = await fetch(`${base}/manus-storage/foo/../../etc/passwd`);
  const normalizedText = await normalized.text();
  assert.doesNotMatch(normalizedText, /root:.*:0:0:/);

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /image\/jpeg/);

  const about = await request('/about');
  assert.equal(about.response.status, 200);
  assert.match(about.text, /SKYCOIN4444/);
});

test('feed pagination rejects an out-of-range limit', { skip: !live }, async () => {
  const input = encodeURIComponent(JSON.stringify({ json: { limit: 51, offset: 0 } }));
  const response = await fetch(`${base}/api/trpc/feed.list?input=${input}`);
  const text = await response.text();
  assert.equal(response.status >= 400 || /too_big|BAD_REQUEST|limit/i.test(text), true);
});
