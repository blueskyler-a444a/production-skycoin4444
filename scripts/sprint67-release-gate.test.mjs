import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('release gate keeps financial and PGP defaults fail-closed', () => {
  assert.match(read('.env.example'), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read('.env.example'), /ENABLE_PGP_REGISTRATION=false/);
  assert.match(read('.env.example'), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read('scripts/check-prod-env.mjs'), /ENABLE_FINANCIAL_FEATURES must be false/);
});

test('release gate includes Sprint 67 hardening, HTTP, and gate tests', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint67-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint67-http\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint67-release-gate\.test\.mjs/);
});

test('release gate still requires Sprint 66 and main ecosystem coverage', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint66-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/economy-profitability\.test\.mjs/);
  assert.match(pkg, /scripts\/imageboards-theme-pgp\.test\.mjs/);
  assert.match(pkg, /scripts\/ecosystem-super-shop\.test\.mjs/);
  assert.match(pkg, /scripts\/sky-school-gaming-upgrade\.test\.mjs/);
});

test('merged routes keep 2-step PGP login and fail-closed checkout copy', () => {
  assert.match(read('client/src/App.tsx'), /PgpLogin/);
  assert.match(read('client/src/pages/SignUp.tsx'), /initialMode="register"/);
  assert.match(read('client/src/pages/Economy.tsx'), /SKY444T|unit-economics|fee/i);
  assert.match(read('client/src/pages/Boards.tsx'), /boards/);
  assert.match(read('shared/sky444t-treasury.ts'), /1_000_000/);
});

test('founder portraits stay on the About page', () => {
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.match(read('client/src/lib/localMedia.ts'), /founder-1-glasses\.jpg/);
});

test('Sentry scrubbing and HTTP 410 login remain wired', () => {
  assert.match(read('shared/sentry.ts'), /scrubSentryEvent/);
  assert.match(read('server/_core/oauth.ts'), /status\(410\)/);
  assert.match(read('server/_core/index.ts'), /runtime-config/);
  assert.doesNotMatch(read('.env.example'), /https:\/\/[a-z0-9]+@/);
});
