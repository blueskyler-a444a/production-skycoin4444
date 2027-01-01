import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('email login is flagged, hashed, and reported without replacing PGP', () => {
  assert.match(read('server/_core/email-flag.ts'), /ENABLE_EMAIL_LOGIN === "true"/);
  assert.match(read('server/_core/email-auth.ts'), /\/api\/auth\/status/);
  assert.match(read('server/_core/email-auth.ts'), /\/api\/auth\/email\/register/);
  assert.match(read('server/_core/email-auth.ts'), /\/api\/auth\/email\/login/);
  assert.match(read('server/_core/password.ts'), /BCRYPT_COST = 12/);
  assert.match(read('server/_core/index.ts'), /registerEmailAuthRoutes/);
  assert.match(read('server/_core/index.ts'), /registerPgpAuthRoutes/);
  assert.match(read('client/src/components/LoginHub.tsx'), /login-tab-email/);
  assert.match(read('client/src/components/LoginHub.tsx'), /login-tab-pgp/);
  assert.match(read('client/src/components/LoginHub.tsx'), /Play games without signing in/);
  assert.match(read('client/src/components/EmailAuthFlow.tsx'), /data-testid="email-auth-form"/);
  assert.match(read('client/src/components/EmailAuthFlow.tsx'), /type="submit"/);
  assert.match(read('client/src/components/EmailAuthFlow.tsx'), /autoComplete="email"/);
  assert.match(read('client/src/components/EmailAuthFlow.tsx'), /new-password/);
  assert.match(read('client/src/components/EmailAuthFlow.tsx'), /current-password/);
  assert.match(read('client/src/components/EmailAuthFlow.tsx'), /email-password-policy/);
  assert.match(read('client/src/App.tsx'), /path="\/register"/);
  assert.match(read('server/routers.ts'), /passwordHash: _passwordHash/);
  assert.match(read('server/_core/canonical-origin.ts'), /skycoin4444\.net/);
  assert.match(read('server/_core/email-auth.ts'), /Admin accounts sign in with PGP only/);
  assert.match(read('server/_core/email-auth.ts'), /PGP account without a password/);
  assert.match(read('client/src/components/LoginHub.tsx'), /href="\/play"/);
  assert.doesNotMatch(read('client/src/components/LoginHub.tsx'), /href="\/game\/blackjack"/);
  assert.match(read('.env.example'), /ENABLE_EMAIL_LOGIN=false/);
  assert.match(read('.env.example'), /RESEND_API_KEY=/);
  assert.doesNotMatch(read('.env.example'), /RESEND_API_KEY=.+/);
  assert.match(read('server/_core/oauth.ts'), /status\(410\)/);
});

test('email accounts are created as ordinary users', () => {
  assert.match(read('server/email-auth-store.ts'), /role: "user"/);
  assert.doesNotMatch(read('server/_core/email-auth.ts'), /ensureAdminRoleForFingerprint\(user\.id, user\.email/);
  assert.match(read('client/src/components/AccountLinkingPanel.tsx'), /\/api\/auth\/email\/link/);
  assert.match(read('client/src/components/AccountLinkingPanel.tsx'), /\/api\/auth\/email\/pgp\/challenge/);
});
