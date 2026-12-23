import test from 'node:test';
import assert from 'node:assert/strict';
import { liveServerAvailable } from './live-server.mjs';

const base = process.env.SPRINT67_BASE_URL || process.env.SPRINT66_BASE_URL || process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

const live = await liveServerAvailable(base);

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live health stays fail-closed and legacy login stays 410', { skip: !live }, async () => {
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

test('PGP registration stays 503 while production defaults are off', { skip: !live }, async () => {
  const status = await request('/api/auth/pgp/status');
  assert.equal(status.response.status, 200);
  assert.equal(JSON.parse(status.text).registrationEnabled, false);

  const challenge = await fetch(`${base}/api/auth/pgp/register/challenge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'sprint67', publicKey: 'not-a-key' }),
  });
  assert.equal(challenge.status, 503);
});

test('merged public shells for login, boards, economy, marketplace, and about stay reachable', { skip: !live }, async () => {
  for (const path of ['/login', '/signup', '/boards', '/economy', '/marketplace', '/about', '/sky-school', '/gaming-for-charity']) {
    const page = await request(path);
    assert.equal(page.response.status, 200, path);
    assert.match(page.text, /SKYCOIN4444/);
    const csp = page.response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }
});

test('public tRPC catalogs for boards, shop, school, and economy answer without a session', { skip: !live }, async () => {
  const boards = await fetch(`${base}/api/trpc/boards.list`);
  assert.equal(boards.status, 200);
  assert.match(await boards.text(), /dev|general|charity/);

  const shopInput = encodeURIComponent(JSON.stringify({ json: { category: 'all', sort: 'featured' } }));
  const shop = await fetch(`${base}/api/trpc/ecosystemPillars.shopCatalog?input=${shopInput}`);
  assert.equal(shop.status, 200);
  assert.match(await shop.text(), /SS-FIDO2-OBSIDIAN|products/);

  const school = await fetch(`${base}/api/trpc/skySchoolAcademy.catalog`);
  assert.equal(school.status, 200);
  assert.match(await school.text(), /full-stack|tracks/);

  const economy = await fetch(`${base}/api/trpc/economyProfitability.marketplace`);
  assert.equal(economy.status, 200);
});

test('anonymous protected mutations for school checkout and board hide fail closed', { skip: !live }, async () => {
  const checkout = await fetch(`${base}/api/trpc/economyProfitability.checkoutSchool`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { tierId: 'pro' } }),
  });
  const checkoutText = await checkout.text();
  assert.equal(checkout.status === 401 || /UNAUTHORIZED|Please login/i.test(checkoutText), true);

  const hide = await fetch(`${base}/api/trpc/boards.hide`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { postId: 1, hidden: true } }),
  });
  const hideText = await hide.text();
  assert.equal(hide.status === 401 || /UNAUTHORIZED|Please login/i.test(hideText), true);
});

test('founder portraits stay local on the live About build', { skip: !live }, async () => {
  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /image\/jpeg/);
  const about = await request('/about');
  assert.equal(about.response.status, 200);
  assert.match(about.text, /SKYCOIN4444/);
});
