import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.SPRINT48_BASE_URL;

async function get(path) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual' });
  const text = await response.text();
  return { response, text };
}

test('live security headers, health, auth, and admin gates', { skip: !base }, async () => {
  const home = await get('/');
  assert.equal(home.response.status, 200);
  const csp = home.response.headers.get('content-security-policy') ?? '';
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /sha256-/);
  assert.equal(home.response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(home.response.headers.get('x-frame-options') === 'SAMEORIGIN' || home.response.headers.get('x-frame-options') === 'DENY' || csp.includes("frame-ancestors 'none'"), true);

  const health = await get('/api/health');
  assert.equal(health.response.status, 200);
  const healthJson = JSON.parse(health.text);
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);
  assert.equal(typeof healthJson.services.database.status, 'string');

  const cache = await get('/api/cache-stats');
  assert.equal(cache.response.status, 401);

  const metrics = await get('/api/metrics');
  assert.equal(metrics.response.status, 401);

  const pgp = await fetch(`${base}/api/auth/pgp/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'blocked', publicKey: 'not-a-key' }),
  });
  assert.equal(pgp.status, 503);

  const stripe = await fetch(`${base}/api/stripe/webhook`, { method: 'POST', body: '{}' });
  assert.equal(stripe.status, 503);
});
