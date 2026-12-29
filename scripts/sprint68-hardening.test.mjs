import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Sprint 68 honesty copy replaces live economy and live leaderboard claims', () => {
  assert.match(read('client/src/pages/Economy.tsx'), /SANDBOX ECONOMY/);
  assert.doesNotMatch(read('client/src/pages/Economy.tsx'), /LIVE ECONOMY/);
  assert.match(read('client/src/pages/GamingHub.tsx'), /Stored leaderboard/);
  assert.doesNotMatch(read('client/src/pages/GamingHub.tsx'), /Live leaderboard|live boards/);
  assert.match(read('client/src/pages/GamingForCharity.tsx'), /Stored leaderboard/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /modeled/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Escrow preview/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Cart fail-closed/);
  assert.match(read('client/src/pages/SkySchool.tsx'), /disabled=\{!sandbox \|\| !isAuthenticated \|\| checkout\.isPending\}/);
  assert.match(read('server/ecosystem-pillars-store.ts'), /sandbox cart stays fail-closed/);
});

test('Sprint 68 keeps leftover dating, age-gated, and AI-ops pages honest', () => {
  for (const path of [
    'client/src/pages/AgeGate.tsx',
    'client/src/pages/NSFWFeed.tsx',
    'client/src/pages/DevOps.tsx',
    'client/src/pages/SentimentPipeline.tsx',
  ]) {
    assert.match(read(path), /HonestPreviewPage/);
  }
  assert.match(read('client/src/pages/SituationRoom.tsx'), /does not invent a live civilization score/);
  assert.match(read('client/src/pages/Wallet.tsx'), /No real-money wallet is connected/);
  assert.match(read('client/src/pages/Mining.tsx'), /Mining rewards are disabled/);
});

test('Sprint 68 polishes core and merged routes without changing About portraits', () => {
  assert.match(read('client/src/pages/Home.tsx'), /stored video rooms/);
  assert.match(read('client/src/pages/Home.tsx'), /Stored sessions/);
  assert.doesNotMatch(read('client/src/pages/Home.tsx'), /Join live|Online now/);
  assert.match(read('client/src/pages/Explore.tsx'), /Stored trending posts/);
  assert.match(read('client/src/pages/Explore.tsx'), /surface-card/);
  assert.doesNotMatch(read('client/src/pages/Explore.tsx'), /className="card"/);
  assert.match(read('client/src/pages/Ecosystem.tsx'), /Browse the catalog; checkout stays off/);
  assert.doesNotMatch(read('client/src/pages/Ecosystem.tsx'), /Buy, sell & monetize|Learn, earn & get certified/);
  assert.match(read('client/src/pages/VideoLiveHub.tsx'), /Stored record/);
  assert.match(read('client/src/components/PgpAuthFlow.tsx'), /overflow-x-hidden/);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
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

test('Sprint 68 runbook, Caddy, and env defaults stay PGP-only and fail-closed', () => {
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /Login is PGP signed-challenge only/);
  assert.doesNotMatch(runbook, /OAuth values/);
  assert.doesNotMatch(runbook, /Rotate OAuth credentials/);
  assert.match(read('deploy/caddy/Caddyfile'), /www\.skycoin4444\.com/);
  assert.match(read('deploy/caddy/Caddyfile'), /skycoin4444\.net/);
  assert.match(read('deploy/caddy/Caddyfile.staging'), /staging\.skycoin4444\.com/);
  assert.match(read('.env.example'), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read('.env.example'), /ENABLE_PGP_REGISTRATION=false/);
  assert.match(read('.env.production.example'), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read('server/_core/index.ts'), /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
  assert.match(read('server/_core/oauth.ts'), /status\(410\)/);
});

test('smoke verification now covers merged economy, boards, shop, school, and gaming shells', () => {
  const smoke = read('scripts/smoke-verify.mjs');
  for (const path of ['/economy', '/boards', '/marketplace', '/sky-school', '/gaming', '/gaming-for-charity', '/wallet', '/messages', '/social', '/video', '/status']) {
    assert.match(smoke, new RegExp(path.replace('/', '\\/')));
  }
});
