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

test('release gate includes Sprint 69 hardening, HTTP, and gate tests', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint69-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint69-http\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint69-release-gate\.test\.mjs/);
});

test('release gate still requires Sprint 68 and merged walkthrough coverage', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint68-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/pgp-only-login\.test\.mjs/);
  assert.match(read('client/src/components/PgpWalkthrough.tsx'), /useState<ToolTab>\("pgpony"\)/);
});

test('Sprint 69 chrome and focused auth layout stay on the release branch', () => {
  assert.match(read('client/src/pages/Home.tsx'), /cyber-shell/);
  assert.match(read('client/src/pages/Social.tsx'), /#00ff9d/);
  assert.match(read('client/src/components/AuthFocusBar.tsx'), /Back to home/);
  assert.match(read('client/src/App.tsx'), /AuthFocusBar/);
});

test('landing resources drop leftover archive cards and keep the flagship repository', () => {
  const home = read('client/src/pages/Home.tsx');
  assert.doesNotMatch(home, /Final-intergation-shadowchat-|Skycoin-done-444-fix|SKYCOIN4444-Final-Integration\.zip/);
  assert.doesNotMatch(home, /Development checkpoint/);
  assert.match(home, /href="\/status"/);
  assert.match(home, /https:\/\/github\.com\/blueskyler-a444a\/production-skycoin4444/);
});

test('founder portraits stay on the About page', () => {
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.match(read('client/src/lib/localMedia.ts'), /founder-1-glasses\.jpg/);
  assert.match(read('client/src/pages/About.tsx'), /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
});
