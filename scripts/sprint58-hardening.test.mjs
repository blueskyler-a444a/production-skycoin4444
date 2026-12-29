import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('language-exchange, video-chat, and webhook leftovers no longer invent live records', () => {
  const pages = {
    'client/src/pages/LanguagePartnerDiscovery.tsx': /Stored partner profiles only/,
    'client/src/pages/PracticeSessions.tsx': /Stored sessions for the signed-in account/,
    'client/src/pages/ProgressTracking.tsx': /Stored language progress for the signed-in account/,
    'client/src/pages/TeachingOpportunities.tsx': /Stored teacher profiles only/,
    'client/src/pages/BountySystem.tsx': /Stored bounty records only/,
    'client/src/pages/TranslationEnabledSocialFeed.tsx': /Stored public posts only/,
    'client/src/pages/TranslationEnabledCommunity.tsx': /Stored communities only/,
    'client/src/pages/UnifiedPlatformDashboard.tsx': /Stored language-exchange counts only/,
    'client/src/pages/WebhookManager.tsx': /Stored endpoints for this account/,
    'client/src/pages/VideoChat.tsx': /Video chat is unpublished/,
    'client/src/pages/UnifiedMessaging.tsx': /Language messaging is unpublished/,
    'client/src/pages/LanguageExchangeAdmin.tsx': /Language exchange moderation is unpublished/,
    'client/src/pages/APIKeys.tsx': /API keys are unpublished/,
    'client/src/pages/ChatMVP.tsx': /Action chat is unpublished/,
    'client/src/pages/ActionObjects.tsx': /Action objects are unpublished/,
    'client/src/pages/GameDice.tsx': /Dice wagering is disabled/,
    'client/src/pages/GameSlots.tsx': /Slots wagering is disabled/,
  };
  for (const [path, pattern] of Object.entries(pages)) {
    const source = read(path);
    assert.match(source, pattern, path);
    if (path.endsWith('GameDice.tsx') || path.endsWith('GameSlots.tsx')) {
      assert.match(source, /demo chips|GuestQuickGame|zero cash value/, path);
    } else {
      assert.match(source, /HonestPreviewPage|SimulatedPreviewBanner|Sign in to view stored/, path);
    }
    assert.doesNotMatch(source, /manus-storage|unsplash\.com|picsum\.photos|李明|MOCK_PARTNERS|MOCK_WEBHOOKS|MOCK_CONVERSATIONS/, path);
  }
  const charityGaming = read('client/src/pages/GamingForCharity.tsx');
  assert.match(charityGaming, /Wager games stay fail-closed while ENABLE_FINANCIAL_FEATURES is false/);
  assert.match(charityGaming, /No fiat cash-out/);
  assert.match(charityGaming, /No real-money wagering/);
  assert.doesNotMatch(charityGaming, /manus-storage|unsplash\.com|picsum\.photos|MOCK_PARTNERS/);
  assert.match(read('server/language-exchange-router.ts'), /getLanguagePartners/);
  assert.doesNotMatch(read('server/language-exchange-router.ts'), /Mock favorites for demo|Native Mandarin speaker/);
  assert.doesNotMatch(read('server/teaching-router.ts'), /Mock data - replace with DB query|李明/);
  assert.match(read('client/src/pages/LanguagePartnerDiscovery.tsx'), /trpc\.languageExchange\.getPartners/);
  assert.match(read('client/src/pages/WebhookManager.tsx'), /trpc\.distribution\.listWebhooks/);
  assert.match(read('client/src/pages/KnowledgeBase.tsx'), /No ICO, presale, whitelist, or public token offering is open/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /live delivery unpublished/);
  assert.doesNotMatch(read('client/src/pages/Arcade.tsx'), /Prize: \{t\.prizePool\} SKY444/);
});

test('BullMQ 5 remains pinned to cron-parser 4.9.0', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
  assert.doesNotMatch(read('package.json'), /"bullmq": "\^6/);
});

test('smoke script covers rewritten language, video, and webhook shells', () => {
  assert.equal(existsSync(new URL('../scripts/smoke-verify.mjs', import.meta.url)), true);
  const smoke = read('scripts/smoke-verify.mjs');
  assert.match(smoke, /\/language-partners/);
  assert.match(smoke, /\/video-chat/);
  assert.match(smoke, /\/webhooks/);
  assert.match(smoke, /\/game\/dice/);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /honest unpublished catalog/i);
});

test('rewritten leftover shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of ['/language-partners', '/video-chat', '/webhooks', '/practice-sessions', '/game/dice', '/chat']) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200, path);
    const csp = response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }

  const health = await fetch(`${base}/api/health`);
  const healthJson = await health.json();
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);

  const portrait = await fetch(`${base}/media/founder-5-car.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /jpeg/);
});
