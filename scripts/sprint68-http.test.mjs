import test from 'node:test';
import assert from 'node:assert/strict';
import { liveServerAvailable } from './live-server.mjs';

const base = process.env.SPRINT68_BASE_URL || process.env.SPRINT67_BASE_URL || process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

const live = await liveServerAvailable(base);

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live health stays fail-closed after Sprint 68 polish', { skip: !live }, async () => {
  const health = await request('/api/health');
  assert.equal(health.response.status, 200);
  const body = JSON.parse(health.text);
  assert.equal(body.financialFeaturesEnabled, false);
  assert.equal(body.pgpRegistrationEnabled, false);
  assert.equal(body.services.database.status, 'healthy');

  const login = await request('/api/oauth/login');
  assert.equal(login.response.status, 410);
  assert.equal(JSON.parse(login.text).method, 'pgp-signed-challenge');
});

test('Sprint 68 public shells stay reachable with CSP', { skip: !live }, async () => {
  for (const path of ['/', '/login', '/signup', '/boards', '/economy', '/marketplace', '/sky-school', '/gaming', '/gaming-for-charity', '/wallet', '/mining', '/explore', '/social', '/messages', '/status', '/system-status', '/about', '/video']) {
    const page = await request(path);
    assert.equal(page.response.status, 200, path);
    assert.match(page.text, /SKYCOIN4444/);
    const csp = page.response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }
});

test('authenticated cart and school checkout stay unauthorized without a session', { skip: !live }, async () => {
  const cart = await fetch(`${base}/api/trpc/ecosystemPillars.addToCart`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { sku: 'SS-FIDO2-OBSIDIAN', quantity: 1 } }),
  });
  const cartText = await cart.text();
  assert.equal(cart.status === 401 || /UNAUTHORIZED|Please login/i.test(cartText), true);

  const checkout = await fetch(`${base}/api/trpc/economyProfitability.checkoutSchool`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { tierId: 'pro' } }),
  });
  const checkoutText = await checkout.text();
  assert.equal(checkout.status === 401 || /UNAUTHORIZED|Please login/i.test(checkoutText), true);
});

test('founder portraits stay local on the live About build', { skip: !live }, async () => {
  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /image\/jpeg/);
});
