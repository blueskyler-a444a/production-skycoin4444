import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live core journeys, probes, and auth boundaries', { skip: !base }, async () => {
  for (const path of ['/', '/explore', '/social', '/about', '/governance', '/profile', '/messages', '/system-status']) {
    const page = await request(path);
    assert.equal(page.response.status, 200, path);
  }

  const live = await request('/api/live');
  assert.equal(live.response.status, 200);
  assert.equal(JSON.parse(live.text).status, 'live');

  const ready = await request('/api/ready');
  assert.equal(ready.response.status, 200);
  assert.equal(JSON.parse(ready.text).status, 'ready');

  const health = await request('/api/health');
  const healthJson = JSON.parse(health.text);
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);

  const feed = await request('/api/trpc/feed.list');
  assert.equal(feed.response.status, 200);

  const trending = await request('/api/trpc/feed.trending');
  assert.equal(trending.response.status, 200);

  const create = await fetch(`${base}/api/trpc/feed.create`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { content: 'anonymous post should fail' } }),
  });
  const createText = await create.text();
  assert.equal(create.status === 401 || create.status === 403 || /UNAUTHORIZED|Please login|login/i.test(createText), true);

  const conversations = await request('/api/trpc/dm.conversations');
  assert.equal(conversations.response.status === 401 || conversations.response.status === 403 || /UNAUTHORIZED|Please login|login/i.test(conversations.text), true);

  const me = await request('/api/trpc/auth.me');
  assert.equal(me.response.status, 200);
});
