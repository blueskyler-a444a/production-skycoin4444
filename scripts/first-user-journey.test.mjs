import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const signup = readFileSync(new URL('../client/src/pages/SignUp.tsx', import.meta.url), 'utf8');
const onboarding = readFileSync(new URL('../client/src/pages/Onboarding.tsx', import.meta.url), 'utf8');
const login = readFileSync(new URL('../client/src/pages/PgpLogin.tsx', import.meta.url), 'utf8');
const flow = readFileSync(new URL('../client/src/components/PgpAuthFlow.tsx', import.meta.url), 'utf8');

test('signup routes account creation through the 2-step PGP flow', () => {
  assert.match(signup, /PgpAuthFlow/);
  assert.match(signup, /initialMode="register"/);
  assert.match(signup, /PGP key signed-challenge login only/);
  assert.doesNotMatch(signup, /OAuth|Google|GitHub|Manus|magic.?link|email\/password/i);
  assert.doesNotMatch(signup, /setTimeout|Simulate signup|\$50 Credits|50K\+ Reviews|ONLY .*SPOTS LEFT/);
});

test('signup page does not promise fabricated bonuses, earnings, or social proof', () => {
  assert.match(signup, /No signup bonus, earnings, premium access, or user-count claims are implied/);
  assert.doesNotMatch(signup, /Earn Passive Income|Up to \$10K|1M\+ users|Money-back guarantee/);
});

test('login page exposes PGP signed-challenge only', () => {
  assert.match(login, /PgpAuthFlow/);
  assert.match(flow, /Sign in with a PGP key/);
  assert.match(flow, /\/api\/auth\/pgp\/challenge/);
  assert.match(flow, /\/api\/auth\/pgp\/verify/);
  assert.match(flow, /never uploaded/);
  assert.doesNotMatch(flow, /Google|GitHub|Manus|OAuth|magic.?link|password login/i);
});

test('onboarding explore action navigates to the selected real feature route', () => {
  assert.match(onboarding, /if \(step\.action\) navigate\(step\.action\)/);
  for (const route of ['/hope-ai', '/school', '/arcade', '/community', '/charity']) {
    assert.ok(onboarding.includes(`action: "${route}"`), `missing onboarding route ${route}`);
  }
});

test('onboarding completion marks the final step and reaches dashboard', () => {
  assert.match(onboarding, /setCompleted\(prev => prev\.includes\(currentStep\) \? prev : \[\.\.\.prev, currentStep\]\)/);
  assert.match(onboarding, /else navigate\("\/dashboard"\)/);
  assert.match(onboarding, /Finish tour/);
});
