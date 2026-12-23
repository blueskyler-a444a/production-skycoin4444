import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('header chrome uses one primary CTA and keeps HOPE AI on one line', () => {
  const nav = readFileSync(new URL('../client/src/components/Navigation.tsx', import.meta.url), 'utf8');
  assert.match(nav, /label: "Explore"/);
  assert.match(nav, /whitespace-nowrap/);
  assert.match(nav, /VoiceMuteButton/);
  assert.doesNotMatch(nav, /label: "Go Social"/);
  assert.doesNotMatch(nav, /↓ Click to explore/);
  assert.doesNotMatch(nav, /h-16/);
});

test('quick launch destinations moved into the Explore drawer and keep investor preview', () => {
  const bar = readFileSync(new URL('../client/src/shells/os/QuickLaunchBar.tsx', import.meta.url), 'utf8');
  const nav = readFileSync(new URL('../client/src/components/Navigation.tsx', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../client/src/App.tsx', import.meta.url), 'utf8');
  assert.match(bar, /Investor preview/);
  assert.match(nav, /Open explore destinations/);
  assert.doesNotMatch(app, /<QuickLaunchBar \/>/);
  assert.doesNotMatch(bar, /drip-divider/);
  assert.doesNotMatch(bar, /text-rainbow/);
});

test('muted voice control no longer floats over the nav border', () => {
  const voice = readFileSync(new URL('../client/src/components/AlwaysOnVoice.tsx', import.meta.url), 'utf8');
  assert.match(voice, /if \(muted\) return null/);
  assert.doesNotMatch(voice, /top-\[52px\]/);
  assert.doesNotMatch(voice, />Muted</);
  assert.doesNotMatch(voice, /\? "Muted"/);
});

test('home hero consolidates early-access badges and links to working pages', () => {
  const home = readFileSync(new URL('../client/src/pages/Home.tsx', import.meta.url), 'utf8');
  assert.match(home, /Independent build · Early access/);
  assert.doesNotMatch(home, /BUILT IN PUBLIC/);
  assert.match(home, /href="\/explore"/);
  assert.match(home, /href="\/social"/);
  assert.match(home, /href="\/system-status"/);
  assert.match(home, /href="\/about"/);
});

test('core pages expose empty or loading states', () => {
  const explore = readFileSync(new URL('../client/src/pages/Explore.tsx', import.meta.url), 'utf8');
  const social = readFileSync(new URL('../client/src/pages/Social.tsx', import.meta.url), 'utf8');
  const status = readFileSync(new URL('../client/src/pages/SystemStatus.tsx', import.meta.url), 'utf8');
  const mining = readFileSync(new URL('../client/src/pages/Mining.tsx', import.meta.url), 'utf8');
  const profile = readFileSync(new URL('../client/src/pages/Profile.tsx', import.meta.url), 'utf8');
  const messages = readFileSync(new URL('../client/src/pages/Messages.tsx', import.meta.url), 'utf8');
  assert.match(explore, /No matching categories/);
  assert.match(social, /The feed is quiet right now/);
  assert.match(status, /Status unavailable/);
  assert.match(mining, /Rewards disabled/);
  assert.match(profile, /Sign in to view your profile/);
  assert.match(messages, /No conversations yet/);
});
