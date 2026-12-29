import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Sprint 69 unifies Home and Social on the cyber-noir terminal palette', () => {
  const home = read('client/src/pages/Home.tsx');
  const social = read('client/src/pages/Social.tsx');
  const nav = read('client/src/components/Navigation.tsx');
  assert.match(home, /cyber-shell/);
  assert.match(home, /#00ff9d/);
  assert.match(home, /#f59e0b/);
  assert.match(home, /font-mono/);
  assert.doesNotMatch(home, /oklch\(0\.72_0\.28_305\)|oklch\(0\.72 0\.28 305|gradient-psychedelic|text-rainbow-slow/);
  assert.match(social, /cyber-shell/);
  assert.match(social, /#00ff9d/);
  assert.match(social, /#10141c/);
  assert.match(social, /#07090d/);
  assert.doesNotMatch(social, /purple|#0e0a1a|#07050f|#1a1025|oklch\(0\.72/);
  assert.match(nav, /#07090d/);
  assert.match(nav, /#00ff9d/);
  assert.doesNotMatch(nav, /#07050f|tiedye-shift|text-purple-400|border-purple-900/);
});

test('Sprint 69 hides full site navigation on login and signup', () => {
  const app = read('client/src/App.tsx');
  const bar = read('client/src/components/AuthFocusBar.tsx');
  assert.match(app, /AuthFocusBar/);
  assert.match(app, /isAuthFocusPath/);
  assert.match(app, /\/login/);
  assert.match(app, /\/signup/);
  assert.match(app, /authFocus \?/);
  assert.match(app, /!authFocus && <MobileBottomNav \/>/);
  assert.match(bar, /data-testid="auth-focus-bar"/);
  assert.match(bar, /Back to home/);
  assert.match(bar, /SKYCOIN4444/);
  assert.match(bar, /href="\/"/);
  assert.doesNotMatch(bar, /NAV_GROUPS|Explore destinations|MobileBottomNav/);
});

test('Sprint 69 keeps the PGPony walkthrough on login and signup', () => {
  const flow = read('client/src/components/PgpAuthFlow.tsx');
  const walkthrough = read('client/src/components/PgpWalkthrough.tsx');
  assert.match(flow, /PgpWalkthrough/);
  assert.match(flow, /lg:grid-cols-2/);
  assert.match(flow, /overflow-x-hidden/);
  assert.match(flow, /Checking PGP enrollment status/);
  assert.match(walkthrough, /New to PGP\? Step-by-step walkthrough/);
  assert.match(walkthrough, /useState<ToolTab>\("pgpony"\)/);
  assert.match(walkthrough, /PGPony · recommended/);
  assert.match(read('client/src/pages/PgpLogin.tsx'), /LoginHub/);
  assert.match(read('client/src/components/LoginHub.tsx'), /PgpAuthFlow/);
  assert.match(read('client/src/pages/SignUp.tsx'), /initialMode="register"/);
});

test('Sprint 69 landing resources keep System Status and the flagship repository only', () => {
  const home = read('client/src/pages/Home.tsx');
  const layout = read('client/src/components/AppLayout.tsx');
  for (const source of [home, layout]) {
    assert.doesNotMatch(source, /Final-intergation-shadowchat-|Skycoin-done-444-fix|SKYCOIN4444-Final-Integration\.zip|drive\.google\.com\/file\/d\/1HKXHGjYNu2FUa41b4aiPelf75ThRZ_Za/);
    assert.doesNotMatch(source, /Development checkpoint|Feature availability and launch status are disclosed honestly/);
    assert.match(source, /href="\/status"/);
    assert.match(source, /https:\/\/github\.com\/blueskyler-a444a\/production-skycoin4444/);
  }
  assert.match(home, /System Status/);
  assert.doesNotMatch(home, /Project Archive|GitHub \(Final\)|GitHub \(Prod\)|Download ZIP/);
});

test('Sprint 69 leaves About founder portraits and bio copy unchanged', () => {
  const about = read('client/src/pages/About.tsx');
  assert.match(about, /FOUNDER_GALLERY/);
  assert.match(about, /Founder photos/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.match(about, /Founder & CEO · Software Engineer/);
  assert.doesNotMatch(about, /cyber-shell|#00ff9d|#07090d/);
  for (const file of [
    'founder-1-glasses.jpg',
    'founder-2-archway.jpg',
    'founder-3-garden.jpg',
    'founder-4-skyline.jpg',
    'founder-5-car.jpg',
  ]) {
    assert.equal(existsSync(new URL(`../client/public/media/${file}`, import.meta.url)), true);
  }
});
