import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const index = readFileSync(new URL('../server/_core/index.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const social44 = readFileSync(new URL('../server/social44-routes.ts', import.meta.url), 'utf8');
const oauth = readFileSync(new URL('../server/_core/oauth.ts', import.meta.url), 'utf8');
const dockerfile = readFileSync(new URL('../Dockerfile', import.meta.url), 'utf8');
const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');

test('env example exists with fail-closed financial and PGP defaults', () => {
  assert.equal(existsSync(new URL('../.env.example', import.meta.url)), true);
  assert.match(example, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(example, /PGP_REGISTRATION_ENABLED=false/);
  assert.match(example, /JWT_SECRET=/);
});

test('social44 router is mounted and poll creation is structurally complete', () => {
  assert.match(routers, /social44: social44Router/);
  assert.match(social44, /createPoll: protectedProcedure/);
  assert.match(social44, /return \{ success: true, pollId:/);
  assert.match(social44, /markDMRead: protectedProcedure/);
});

test('legacy OAuth login fails closed and PGP sessions stay short-lived', () => {
  const pgp = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');
  assert.match(oauth, /status\(410\)/);
  assert.match(oauth, /pgp-signed-challenge/);
  assert.match(oauth, /PGP key signed-challenge authentication only/);
  assert.doesNotMatch(oauth, /ONE_YEAR_MS/);
  assert.doesNotMatch(oauth, /createSessionToken/);
  assert.match(pgp, /8 \* 60 \* 60 \* 1000/);
});

test('operational endpoints avoid leaking internals and fail closed on payments', () => {
  assert.match(index, /requireAdmin/);
  assert.match(index, /\/api\/cache-stats/);
  assert.match(index, /\/api\/metrics/);
  assert.doesNotMatch(index, /pid: process\.pid/);
  assert.match(index, /Payment webhooks are disabled/);
  assert.match(index, /Webhook verification failed/);
  assert.match(index, /JWT_SECRET must contain at least 48 characters/);
});

test('docker install respects the committed lockfile', () => {
  assert.match(dockerfile, /pnpm install --frozen-lockfile/);
});

test('production HTML does not ship unsubstituted analytics placeholders', () => {
  const html = readFileSync(new URL('../client/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /%VITE_ANALYTICS_ENDPOINT%/);
  assert.doesNotMatch(html, /%VITE_ANALYTICS_WEBSITE_ID%/);
});

test('vite build does not use circular manual vendor chunks', () => {
  const vite = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(vite, /manualChunks/);
});

test('price ticker does not publish simulated live quotes', () => {
  const ticker = readFileSync(new URL('../client/src/components/PriceTicker.tsx', import.meta.url), 'utf8');
  assert.match(ticker, /no verified price source is connected/);
  assert.doesNotMatch(ticker, /Simulate live price updates/);
  assert.doesNotMatch(ticker, /SKY444/);
  assert.doesNotMatch(ticker, /height: "32px"/);
});

test('quick launch bar does not advertise a live ICO', () => {
  const bar = readFileSync(new URL('../client/src/shells/os/QuickLaunchBar.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(bar, /Investors \/ ICO/);
  assert.doesNotMatch(bar, /🔥 LIVE/);
  assert.doesNotMatch(bar, /● LIVE/);
  assert.doesNotMatch(bar, /badge: "P2E"/);
  assert.doesNotMatch(bar, /badge: "Earn"/);
  assert.match(bar, /Investor preview/);
});

test('legacy shell keeps a single mobile bottom navigation', () => {
  const app = readFileSync(new URL('../client/src/App.tsx', import.meta.url), 'utf8');
  assert.match(app, /<MobileBottomNav \/>/);
  assert.doesNotMatch(app, /BottomTabBar/);
});
