import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('deeper catalog routes no longer invent live telemetry or prices', () => {
  const pages = {
    'client/src/pages/MatchChat.tsx': /Dating chat is unpublished/,
    'client/src/pages/AIMatchmaker.tsx': /AI matchmaking is unpublished/,
    'client/src/pages/DatingPremium.tsx': /Paid dating plans are disabled/,
    'client/src/pages/MatchSpace.tsx': /Match space is unpublished/,
    'client/src/pages/NSFWFeed.tsx': /Age-gated feeds are unpublished/,
    'client/src/pages/NSFWPlatform.tsx': /ShadowFans is unpublished/,
    'client/src/pages/AgeGate.tsx': /Age-gated content is unpublished/,
    'client/src/pages/ContentVault.tsx': /Premium vault items are unpublished/,
    'client/src/pages/SentimentPipeline.tsx': /Sentiment scanning is unpublished/,
    'client/src/pages/DevOps.tsx': /DevOps telemetry is unpublished/,
    'client/src/pages/EconomyControl.tsx': /Economy controls are disabled/,
    'client/src/pages/CompanySimulator.tsx': /Company forecasts are unpublished/,
    'client/src/pages/DataLake.tsx': /Data lake telemetry is unpublished/,
    'client/src/pages/WorldBrain.tsx': /World brain telemetry is unpublished/,
    'client/src/pages/WorldSimulationControl.tsx': /World simulation is unpublished/,
    'client/src/pages/BattlePass.tsx': /Battle pass rewards are disabled/,
    'client/src/pages/SpinWheel.tsx': /Spin rewards are disabled/,
    'client/src/pages/PredictiveSystems.tsx': /Forecasts are unpublished/,
    'client/src/pages/EnterpriseAnalytics.tsx': /Stored economy health/,
    'client/src/pages/SituationRoom.tsx': /Stored orchestrator, economy, governance, and risk records/,
    'client/src/pages/Achievements.tsx': /Stored unlocks for the signed-in account/,
  };
  for (const [path, pattern] of Object.entries(pages)) {
    const source = read(path);
    assert.match(source, pattern, path);
    if (path.endsWith('SpinWheel.tsx')) {
      assert.match(source, /demo chips|GuestQuickGame|zero cash value/, path);
    } else {
      assert.match(source, /HonestPreviewPage|SimulatedPreviewBanner|Sign in to view stored/, path);
    }
    assert.doesNotMatch(source, /manus-storage|unsplash\.com|picsum\.photos/, path);
  }
  assert.doesNotMatch(read('client/src/pages/DatingHome.tsx'), /MOCK_PROFILES|\$2\.99|Alex Rivera/);
  assert.doesNotMatch(read('client/src/pages/NSFWFeed.tsx'), /MOCK_CONTENT|9\.99|2257/);
  assert.doesNotMatch(read('client/src/pages/NSFWPlatform.tsx'), /ShadowMuse|\$284K|Math\.random/);
  assert.doesNotMatch(read('client/src/pages/DatingPremium.tsx'), /\$9\.99|\$24\.99/);
  assert.doesNotMatch(read('client/src/pages/EconomyControl.tsx'), /\$2\.4M|Marketplace Fees/);
  assert.doesNotMatch(read('client/src/pages/DevOps.tsx'), /\$15M valuation|2,847 req\/s/);
  assert.doesNotMatch(read('client/src/pages/SentimentPipeline.tsx'), /LIVE SCANNING|Reddit r\/crypto/);
  assert.doesNotMatch(read('client/src/pages/EnterpriseAnalytics.tsx'), /Math\.random|8,412|45_000_000/);
  assert.doesNotMatch(read('client/src/pages/SituationRoom.tsx'), />LIVE</);
  assert.doesNotMatch(read('client/src/pages/AIBrain.tsx'), /LIVE AI|smarter than ChatGPT|accuracy: 94/);
  assert.doesNotMatch(read('client/src/pages/AIIntelligenceHub.tsx'), />LIVE</);
  assert.doesNotMatch(read('client/src/pages/AIIntelligenceHub.tsx'), /< 50ms/);
  assert.match(read('client/src/pages/PredictiveSystems.tsx'), /trpc\.platform\.stats/);
  assert.match(read('client/src/pages/EnterpriseAnalytics.tsx'), /trpc\.enterprise\.economy\.healthReport/);
  assert.match(read('client/src/pages/Achievements.tsx'), /trpc\.gamefi\.achievements/);
  assert.match(read('client/src/pages/KnowledgeBase.tsx'), /No ICO, presale, whitelist, or public token offering is open/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /Age-gated feeds are unpublished/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /Sentiment scanning is unpublished/);
  assert.doesNotMatch(read('client/src/pages/PlatformMap.tsx'), />LIVE</);
});

test('BullMQ 5 remains pinned to cron-parser 4.9.0', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
  assert.doesNotMatch(read('package.json'), /"bullmq": "\^6/);
});

test('smoke script covers rewritten catalog shells and founder media', () => {
  assert.equal(existsSync(new URL('../scripts/smoke-verify.mjs', import.meta.url)), true);
  const smoke = read('scripts/smoke-verify.mjs');
  assert.match(smoke, /\/dating/);
  assert.match(smoke, /\/nsfw-feed/);
  assert.match(smoke, /\/sentiment/);
  assert.match(smoke, /founder-1-glasses\.jpg/);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /honest unpublished catalog/i);
});

test('rewritten catalog shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of ['/dating', '/nsfw-feed', '/age-gate', '/sentiment', '/devops', '/situation-room']) {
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
