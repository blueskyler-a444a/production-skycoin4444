import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('legacy OAuth routes fail closed with HTTP 410 in source', () => {
  const oauth = read('server/_core/oauth.ts');
  assert.match(oauth, /status\(410\)/);
  assert.match(oauth, /pgp-signed-challenge/);
  assert.match(oauth, /\/api\/oauth\/callback/);
  assert.match(oauth, /\/api\/auth\/login/);
  assert.doesNotMatch(oauth, /exchangeCodeForToken/);
  assert.doesNotMatch(oauth, /code and state are required/);
});

test('PGP registration stays fail-closed unless explicitly enabled', () => {
  const pgp = read('server/_core/pgp-auth.ts');
  assert.match(pgp, /\/api\/auth\/pgp\/register/);
  assert.match(pgp, /503/);
  assert.match(pgp, /isPgpRegistrationEnabled/);
  assert.match(read('server/_core/pgp-flag.ts'), /flag === "true"/);
  assert.match(read('.env.example'), /ENABLE_PGP_REGISTRATION=false/);
  assert.match(read('.env.example'), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read('server/_core/index.ts'), /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
  assert.match(read('server/_core/index.ts'), /financialFeaturesEnabled: process\.env\.ENABLE_FINANCIAL_FEATURES === "true"/);
});

test('wallet and charity money movement stay fail-closed in source', () => {
  const routers = read('server/routers.ts');
  assert.match(routers, /Wallet transfers are disabled in this preview/);
  assert.match(routers, /Transfers are disabled in this preview/);
  assert.match(routers, /No funds were moved or recorded/);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.equal(existsSync(new URL('../client/public/media/founder-1-glasses.jpg', import.meta.url)), true);
});

test('signup no longer launches a legacy OAuth portal', () => {
  const signup = read('client/src/pages/SignUp.tsx');
  const login = read('client/src/const.ts');
  const nav = read('client/src/components/Navigation.tsx');
  assert.match(signup, /PGP key signed-challenge login remains supported|PGP signed-challenge authentication only/);
  assert.match(signup, /LoginHub/);
  assert.match(login, /\/login/);
  assert.doesNotMatch(login, /app-auth/);
  assert.doesNotMatch(signup, /configured OAuth portal/);
  assert.doesNotMatch(nav, /Google SSO|getGoogleLoginUrl|>Google</);
});

test('Sentry helpers still scrub secrets and never hardcode a DSN', () => {
  assert.match(read('shared/sentry.ts'), /scrubSentryEvent/);
  assert.match(read('shared/sentry.ts'), /SENTRY_REDACTED/);
  assert.doesNotMatch(read('.env.example'), /https:\/\/[a-z0-9]+@/);
  assert.doesNotMatch(read('server/_core/sentry.ts'), /https:\/\/[a-z0-9]{8,}@/);
});

test('checklist records live DNS, fail-closed production flags, and staging Sentry DSN names', () => {
  const checklist = read('PRODUCTION_CHECKLIST.md');
  assert.match(checklist, /skycoin4444\.com/);
  assert.match(checklist, /staging\.skycoin4444\.com/);
  assert.match(checklist, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(checklist, /SENTRY_DSN/);
  assert.doesNotMatch(checklist, /https:\/\/[a-z0-9]{8,}@/);
});
