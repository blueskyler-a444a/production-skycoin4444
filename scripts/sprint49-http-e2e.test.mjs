import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual', ...options });
  const text = await response.text();
  return { response, text };
}

test('live auth, admin, CSP, messaging, and fail-closed financial gates', { skip: !base }, async () => {
  const home = await request('/');
  assert.equal(home.response.status, 200);
  const csp = home.response.headers.get('content-security-policy') ?? '';
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(home.response.headers.get('x-content-type-options'), 'nosniff');

  const health = await request('/api/health');
  assert.equal(health.response.status, 200);
  const healthJson = JSON.parse(health.text);
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);

  assert.equal((await request('/api/metrics')).response.status, 401);
  assert.equal((await request('/api/cache-stats')).response.status, 401);

  const pgp = await fetch(`${base}/api/auth/pgp/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'blocked', publicKey: 'not-a-key' }),
  });
  assert.equal(pgp.status, 503);

  const stripe = await fetch(`${base}/api/stripe/webhook`, { method: 'POST', body: '{}' });
  assert.equal(stripe.status, 503);

  const upload = await fetch(`${base}/api/upload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ filename: 'x.txt', data: 'Zg==', contentType: 'text/plain' }),
  });
  assert.equal(upload.status, 401);

  const ai = await request('/api/ai/code-stream?prompt=hello');
  assert.equal(ai.response.status, 401);

  const notes = await request('/api/notifications/stream');
  assert.equal(notes.response.status, 401);

  const oauth = await request('/api/oauth/callback');
  assert.equal(oauth.response.status, 410);
  assert.match(oauth.text, /PGP key signed-challenge authentication only/);
  assert.match(oauth.text, /pgp-signed-challenge/);
  assert.doesNotMatch(oauth.text, /JWT_SECRET|DATABASE_URL|stack/i);

  const traversal = await request('/manus-storage/%2e%2e%2fetc/passwd');
  assert.equal(traversal.response.status, 400);
  assert.match(traversal.text, /Invalid storage key/);

  const dm = await fetch(`${base}/api/trpc/social44.sendDM`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ json: { recipientId: 2, content: 'hello' } }),
  });
  const dmText = await dm.text();
  assert.equal(dm.status === 401 || dm.status === 403 || /UNAUTHORIZED|Please login|login/i.test(dmText), true);

  const admin = await fetch(`${base}/api/trpc/wave4Admin.getUsers`);
  const adminText = await admin.text();
  assert.equal(admin.status === 401 || admin.status === 403 || /UNAUTHORIZED|FORBIDDEN|Please login|admin/i.test(adminText), true);

  const ico = await fetch(`${base}/api/trpc/ico.getStats`);
  assert.equal(ico.status, 200);
  const icoJson = JSON.parse(await ico.text());
  const stats = icoJson?.result?.data?.json ?? icoJson?.result?.data ?? icoJson;
  assert.equal(stats.saleOpen, false);
  assert.equal(stats.totalRaisedUSD, 0);

  const listUsers = await fetch(`${base}/api/trpc/listUsers`);
  const listUsersText = await listUsers.text();
  assert.equal(listUsers.status === 401 || listUsers.status === 403 || /UNAUTHORIZED|FORBIDDEN|Please login|admin/i.test(listUsersText), true);

  const auditLogs = await fetch(`${base}/api/trpc/getAuditLogs`);
  const auditLogsText = await auditLogs.text();
  assert.equal(auditLogs.status === 401 || auditLogs.status === 403 || /UNAUTHORIZED|FORBIDDEN|Please login|admin/i.test(auditLogsText), true);

  const challenge = await fetch(`${base}/api/auth/pgp/challenge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fingerprint: 'A'.repeat(40) }),
  });
  const challengeText = await challenge.text();
  assert.equal(challenge.status, 401);
  assert.match(challengeText, /Unable to issue a login challenge/);
  assert.doesNotMatch(challengeText, /Active identity not found/);
});
