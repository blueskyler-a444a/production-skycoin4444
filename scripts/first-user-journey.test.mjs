import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const signup = readFileSync(new URL('../client/src/pages/SignUp.tsx', import.meta.url), 'utf8');
const onboarding = readFileSync(new URL('../client/src/pages/Onboarding.tsx', import.meta.url), 'utf8');

test('signup routes account access through PGP signed-challenge guidance', () => {
  assert.match(signup, /PGP signed-challenge authentication only/);
  assert.match(signup, /\/api\/auth\/pgp\/guidance/);
  assert.doesNotMatch(signup, /getLoginUrl\(\)|OAuth portal|window\.location\.assign/);
  assert.doesNotMatch(signup, /setTimeout|Simulate signup|\$50 Credits|50K\+ Reviews|ONLY .*SPOTS LEFT/);
});

test('signup page does not promise fabricated bonuses, earnings, or social proof', () => {
  assert.match(signup, /No signup bonus, earnings, premium access, or user-count claims are implied/);
  assert.doesNotMatch(signup, /Earn Passive Income|Up to \$10K|1M\+ users|Money-back guarantee/);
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
