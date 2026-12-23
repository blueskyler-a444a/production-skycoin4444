import test from 'node:test';
import assert from 'node:assert/strict';
import { liveServerAvailable } from './live-server.mjs';

const base = process.env.SPRINT65_BASE_URL || process.env.SPRINT64_BASE_URL || process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

const live = await liveServerAvailable(base);

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live legacy login routes return HTTP 410 and PGP guidance stays public', { skip: !live }, async () => {
  for (const path of ['/api/oauth/callback', '/api/auth/login']) {
    const result = await request(path);
    assert.equal(result.response.status, 410, path);
    const body = JSON.parse(result.text);
    assert.equal(body.method, 'pgp-signed-challenge');
    assert.equal(body.login, '/login');
    assert.match(body.error, /PGP key signed-challenge authentication only/);
    assert.doesNotMatch(result.text, /JWT_SECRET|DATABASE_URL|stack/i);
  }

  const guidance = await request('/api/auth/pgp/guidance');
  assert.equal(guidance.response.status, 200);
  assert.match(guidance.text, /public key alone never proves identity/i);

  const register = await fetch(`${base}/api/auth/pgp/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'blocked', publicKey: 'not-a-key' }),
  });
  assert.equal(register.status, 503);

  const challenge = await fetch(`${base}/api/auth/pgp/challenge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fingerprint: 'ZZ' }),
  });
  assert.equal(challenge.status, 400);

  const verify = await fetch(`${base}/api/auth/pgp/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challengeId: 'bad', signature: 'short' }),
  });
  assert.equal(verify.status, 400);

  const health = await request('/api/health');
  const healthJson = JSON.parse(health.text);
  assert.equal(health.response.status, 200);
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);
});

test('live probes, signup shell, and founder media stay intact', { skip: !live }, async () => {
  const live = await request('/api/live');
  assert.equal(live.response.status, 200);
  assert.equal(JSON.parse(live.text).status, 'live');

  const ready = await request('/api/ready');
  assert.equal(ready.response.status, 200);
  assert.equal(JSON.parse(ready.text).status, 'ready');

  const signup = await request('/signup');
  assert.equal(signup.response.status, 200);
  assert.match(signup.response.headers.get('content-security-policy') || '', /default-src 'self'/);

  const about = await request('/about');
  assert.equal(about.response.status, 200);

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /image\/jpeg/);
});

test('anonymous wallet and admin tRPC calls fail closed', { skip: !live }, async () => {
  const wallet = await fetch(`${base}/api/trpc/wallet.send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { to: 'sky1', amount: 1 } }),
  });
  const walletText = await wallet.text();
  assert.equal(wallet.status === 401 || wallet.status === 403 || /UNAUTHORIZED|Please login|login/i.test(walletText), true);

  const admin = await fetch(`${base}/api/trpc/admin.users?input=${encodeURIComponent(JSON.stringify({ json: { limit: 1, offset: 0 } }))}`);
  const adminText = await admin.text();
  assert.equal(admin.status === 401 || admin.status === 403 || /UNAUTHORIZED|FORBIDDEN|Please login|admin/i.test(adminText), true);
});
