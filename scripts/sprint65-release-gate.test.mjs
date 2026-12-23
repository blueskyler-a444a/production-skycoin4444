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

test('release gate includes Sprint 65 auth and hardening tests', () => {
  const pkg = read('package.json');
  assert.match(pkg, /scripts\/sprint65-hardening\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint65-auth-http\.test\.mjs/);
  assert.match(pkg, /scripts\/sprint65-release-gate\.test\.mjs/);
});

test('legacy login source no longer completes an OAuth token exchange', () => {
  const oauth = read('server/_core/oauth.ts');
  assert.match(oauth, /rejectLegacyLogin/);
  assert.doesNotMatch(oauth, /createSessionToken/);
  assert.doesNotMatch(oauth, /upsertUser/);
});

test('HOPE AI disclosure and admin moderation stay separated', () => {
  const hope = read('server/phase6-routers.ts');
  assert.match(hope, /disclosure: publicProcedure/);
  assert.match(hope, /moderateContent: adminProcedure/);
  assert.match(hope, /chat: publicProcedure/);
});

test('Sky School quiz pass mark and charity impact helper stay wired', () => {
  assert.match(read('shared/school-quiz.ts'), /percent >= 70/);
  assert.match(read('server/skyschool-gaming-router.ts'), /scoreSkySchoolQuiz/);
  assert.match(read('shared/charity-impact.ts'), /percentComplete/);
  assert.match(read('server/db.ts'), /computeCampaignImpact/);
});
