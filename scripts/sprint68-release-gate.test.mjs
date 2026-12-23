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

test('release gate includes Sprint 68 hardening, HTTP, and gate tests', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint68-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint68-http\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint68-release-gate\.test\.mjs/);
});

test('release gate still requires Sprint 67 and merged ecosystem coverage', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint67-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/economy-profitability\.test\.mjs/);
  assert.match(pkg, /scripts\/imageboards-theme-pgp\.test\.mjs/);
  assert.match(pkg, /scripts\/sky-school-gaming-upgrade\.test\.mjs/);
});

test('Sprint 68 honesty and fail-closed copy stay on merged routes', () => {
  assert.match(read('client/src/pages/Economy.tsx'), /SANDBOX ECONOMY/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Cart fail-closed|Checkout fail-closed/);
  assert.match(read('client/src/pages/SkySchool.tsx'), /Checkout fail-closed/);
  assert.match(read('client/src/pages/GamingHub.tsx'), /Stored leaderboard/);
  assert.match(read('shared/sky444t-treasury.ts'), /1_000_000/);
});

test('founder portraits stay on the About page', () => {
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.match(read('client/src/lib/localMedia.ts'), /founder-1-glasses\.jpg/);
});
