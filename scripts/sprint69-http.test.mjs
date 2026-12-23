import test from 'node:test';
import assert from 'node:assert/strict';
import { liveServerAvailable } from './live-server.mjs';

const base = process.env.SPRINT69_BASE_URL || process.env.SPRINT68_BASE_URL || process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

const live = await liveServerAvailable(base);

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live health stays fail-closed after Sprint 69 chrome unification', { skip: !live }, async () => {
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

test('Sprint 69 public shells stay reachable with CSP', { skip: !live }, async () => {
  for (const path of ['/', '/social', '/login', '/signup', '/boards', '/about']) {
    const page = await request(path);
    assert.equal(page.response.status, 200, path);
    assert.match(page.text, /SKYCOIN4444/);
    const csp = page.response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }
});

test('PGP registration stays disabled on the live host', { skip: !live }, async () => {
  const status = await request('/api/auth/pgp/status');
  assert.equal(status.response.status, 200);
  const body = JSON.parse(status.text);
  assert.equal(body.registrationEnabled, false);
  assert.equal(body.loginAvailable, true);
});

test('live Home bundle no longer advertises leftover archive repositories', { skip: !live }, async () => {
  const home = await request('/');
  assert.equal(home.response.status, 200);
  const entryAssets = [...home.text.matchAll(/\/assets\/[^"' ]+\.js/g)].map((match) => match[0]);
  assert.ok(entryAssets.length > 0, 'Home HTML should reference a built JavaScript bundle');
  let bundle = home.text;
  for (const asset of entryAssets) {
    const file = await request(asset);
    assert.equal(file.response.status, 200, asset);
    bundle += file.text;
  }
  const homeChunks = [...bundle.matchAll(/assets\/Home-[A-Za-z0-9_-]+\.js/g)].map((match) => `/${match[0]}`);
  assert.ok(homeChunks.length > 0, 'entry bundle should reference the Home chunk');
  for (const asset of homeChunks) {
    const file = await request(asset);
    assert.equal(file.response.status, 200, asset);
    bundle += file.text;
  }
  assert.doesNotMatch(bundle, /Final-intergation-shadowchat-|Skycoin-done-444-fix|SKYCOIN4444-Final-Integration\.zip|Development checkpoint/);
  assert.match(bundle, /blueskyler-a444a\/production-skycoin4444/);
  const status = await request('/status');
  assert.equal(status.response.status, 200);
});

test('founder portraits stay local on the live About build', { skip: !live }, async () => {
  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /image\/jpeg/);
});
