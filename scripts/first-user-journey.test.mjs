import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const signup = readFileSync(new URL('../client/src/pages/SignUp.tsx', import.meta.url), 'utf8');
const onboarding = readFileSync(new URL('../client/src/pages/Onboarding.tsx', import.meta.url), 'utf8');
const login = readFileSync(new URL('../client/src/pages/PgpLogin.tsx', import.meta.url), 'utf8');
const hub = readFileSync(new URL('../client/src/components/LoginHub.tsx', import.meta.url), 'utf8');
const flow = readFileSync(new URL('../client/src/components/PgpAuthFlow.tsx', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../client/src/pages/Dashboard.tsx', import.meta.url), 'utf8');

test('signup routes account creation through email and PGP options', () => {
  assert.match(signup, /LoginHub/);
  assert.match(signup, /initialMode="register"/);
  assert.match(signup, /PGP key signed-challenge login remains supported/);
  assert.match(hub, /EmailAuthFlow/);
  assert.match(hub, /PgpAuthFlow/);
  assert.doesNotMatch(signup, /OAuth|Google|GitHub|Manus/i);
  assert.doesNotMatch(signup, /setTimeout|Simulate signup|\$50 Credits|50K\+ Reviews|ONLY .*SPOTS LEFT/);
});

test('signup page does not promise fabricated bonuses, earnings, or social proof', () => {
  assert.match(signup, /No signup bonus, earnings, premium access, or user-count claims are implied/);
  assert.doesNotMatch(signup, /Earn Passive Income|Up to \$10K|1M\+ users|Money-back guarantee/);
});

test('login page exposes email and PGP signed-challenge', () => {
  assert.match(login, /LoginHub/);
  assert.match(hub, /Email/);
  assert.match(hub, /PGP/);
  assert.match(flow, /Sign in with a PGP key/);
  assert.match(flow, /\/api\/auth\/pgp\/challenge/);
  assert.match(flow, /\/api\/auth\/pgp\/verify/);
  assert.match(flow, /never uploaded/);
  assert.doesNotMatch(flow, /Google|GitHub|Manus|OAuth/i);
});

test('onboarding covers signup, HOPE, interests, first activity, and dashboard', () => {
  for (const phrase of ['Create an account', 'Meet HOPE', 'Choose interests', 'Complete a first activity', 'Your dashboard']) {
    assert.ok(onboarding.includes(phrase) || readFileSync(new URL('../shared/onboarding-journey.ts', import.meta.url), 'utf8').includes(phrase), `missing onboarding phrase ${phrase}`);
  }
  assert.match(onboarding, /Continue as guest/);
  assert.match(onboarding, /Skip/);
  assert.match(onboarding, /navigate\("\/dashboard"\)/);
  assert.match(onboarding, /\/signup/);
  assert.match(onboarding, /\/hope/);
});

test('dashboard supports guests and signed-in next steps', () => {
  assert.match(dashboard, /dashboard-guest/);
  assert.match(dashboard, /Sign in to save progress/);
  assert.match(dashboard, /dashboard-next-steps/);
  assert.match(dashboard, /streak/);
});
