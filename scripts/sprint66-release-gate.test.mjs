import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('release gate keeps financial and PGP defaults fail-closed', () => {
  assert.match(read('.env.example'), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read('.env.example'), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read('scripts/check-prod-env.mjs'), /ENABLE_FINANCIAL_FEATURES must be false/);
  assert.match(read('scripts/check-prod-env.mjs'), /PGP registration must stay false/);
});

test('release gate includes Sprint 66 hardening, HTTP, and gate tests', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint66-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint66-http\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint66-release-gate\.test\.mjs/);
});

test('release gate still requires Sprint 65 auth coverage', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint65-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint65-auth-http\.test\.mjs/);
});

test('error boundary and CSP remain wired for production HTML', () => {
  assert.match(read('client/src/App.tsx'), /ErrorBoundary/);
  assert.match(read('server/_core/security-headers.ts'), /frameAncestors: \["'none'"\]/);
  assert.match(read('server/_core/index.ts'), /Internal server error/);
});

test('Sky School pass mark, charity impact, and wallet fail-closed copy stay wired', () => {
  assert.match(read('shared/school-quiz.ts'), /percent >= 70/);
  assert.match(read('shared/charity-impact.ts'), /percentComplete/);
  assert.match(read('server/routers.ts'), /Wallet transfers are disabled in this preview/);
  assert.match(read('server/routers.ts'), /No funds were moved or recorded/);
});

test('Sentry scrubbing stays shared and DSN-free in committed env examples', () => {
  assert.match(read('shared/sentry.ts'), /scrubSentryEvent/);
  assert.match(read('shared/sentry.ts'), /SENTRY_REDACTED/);
  assert.doesNotMatch(read('.env.example'), /https:\/\/[a-z0-9]+@/);
});

test('founder portraits stay on the About page', () => {
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.match(read('client/src/lib/localMedia.ts'), /founder-1-glasses\.jpg/);
});
