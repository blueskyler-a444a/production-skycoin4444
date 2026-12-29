import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('secondary catalog routes no longer invent live telemetry', () => {
  const pages = {
    'client/src/pages/Live.tsx': /No live streams are published/,
    'client/src/pages/TipJar.tsx': /Tip SKY444T|SKY444T is a testnet utility credit with no cash value/,
    'client/src/pages/PayoutDashboard.tsx': /Creator payouts are disabled/,
    'client/src/pages/Subscriptions.tsx': /Paid subscriptions are disabled/,
    'client/src/pages/NFTGallery.tsx': /NFT listings are unpublished/,
    'client/src/pages/StripeCheckout.tsx': /Checkout is not available/,
    'client/src/pages/Discover.tsx': /stored platform data/,
    'client/src/pages/Events.tsx': /No scheduled events are published/,
    'client/src/pages/Features.tsx': /Feature counts are unpublished/,
    'client/src/pages/KnowledgeBase.tsx': /No ICO, presale, whitelist, or public token offering is open/,
    'client/src/pages/MobileApp.tsx': /No mobile app is published/,
    'client/src/pages/Stories.tsx': /No stories are published yet|Sign in to view published stories/,
    'client/src/pages/Channels.tsx': /No channels are published yet/,
    'client/src/pages/Community.tsx': /No communities are published yet/,
    'client/src/pages/VODArchive.tsx': /No recorded streams are published/,
    'client/src/pages/CreatorAnalytics.tsx': /Creator analytics are unpublished/,
    'client/src/pages/CreatorMonetization.tsx': /Creator payouts are disabled/,
    'client/src/pages/CreatorStudio.tsx': /Studio monetization is disabled/,
    'client/src/pages/LiveReactions.tsx': /Live reaction counts are unpublished/,
    'client/src/pages/ContentScheduler.tsx': /Scheduled posts are unpublished/,
    'client/src/pages/Gaming.tsx': /Play-to-earn is disabled/,
    'client/src/pages/Tournaments.tsx': /Tournament prizes are disabled/,
    'client/src/pages/GameFiQuestBoard.tsx': /Quest rewards are disabled/,
  };
  for (const [path, pattern] of Object.entries(pages)) {
    const source = read(path);
    assert.match(source, pattern, path);
    assert.doesNotMatch(source, /manus-storage|unsplash\.com|picsum\.photos/, path);
  }
  assert.doesNotMatch(read('client/src/pages/Live.tsx'), /mockStreams|Math\.random/);
  assert.doesNotMatch(read('client/src/pages/Stories.tsx'), /DEMO_STORY_GROUPS/);
  assert.doesNotMatch(read('client/src/pages/Channels.tsx'), /SEED_CHANNELS|24800/);
  assert.doesNotMatch(read('client/src/pages/Features.tsx'), /22,680\+/);
  assert.doesNotMatch(read('client/src/pages/Discover.tsx'), /Luna Crypto|124500/);
  assert.doesNotMatch(read('client/src/pages/SocialMedia.tsx'), /12\.4K|nova_ai|Feed curated by Hope AI|TRENDING_TAGS/);
  assert.doesNotMatch(read('client/src/pages/Community.tsx'), /trading-signals|Revenue share participation|discord\.gg\/skycoin4444/);
  assert.doesNotMatch(read('client/src/pages/Gaming.tsx'), /P2E LIVE|earn real SKY444/);
  assert.doesNotMatch(read('client/src/pages/CreatorAnalytics.tsx'), /Math\.random/);
  assert.doesNotMatch(read('client/src/pages/LiveReactions.tsx'), /21261|Simulate incoming/);
  assert.doesNotMatch(read('client/src/pages/GameFiQuestBoard.tsx'), /Claimed \$\{reward\} SKY444|SKY444 Earned/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /ROUTED/);
  assert.doesNotMatch(read('client/src/pages/PlatformMap.tsx'), />LIVE</);
});

test('live and ready probes keep a no-store contract without secrets', () => {
  const index = read('server/_core/index.ts');
  assert.match(index, /app\.get\("\/api\/live"/);
  assert.match(index, /app\.get\("\/api\/ready"/);
  assert.match(index, /PROBE_CACHE_CONTROL/);
  assert.match(read('server/_core/health-probes.ts'), /status: "live"/);
  assert.match(read('server/_core/health-probes.ts'), /status: "ready"/);
  assert.match(read('server/_core/health-probes.ts'), /no-store/);
  assert.doesNotMatch(index, /\/api\/live[\s\S]{0,200}DATABASE_URL/);
});

test('smoke verification script and runbook document probes and post-DNS checks', () => {
  assert.equal(existsSync(new URL('../scripts/smoke-verify.mjs', import.meta.url)), true);
  const smoke = read('scripts/smoke-verify.mjs');
  assert.match(smoke, /\/api\/live/);
  assert.match(smoke, /\/api\/ready/);
  assert.match(smoke, /founder-1-glasses\.jpg/);
  assert.match(smoke, /Caddyfile/);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /external uptime monitor/i);
  assert.match(runbook, /skycoin4444\.com\/api\/live/);
  assert.match(runbook, /staging\.skycoin4444\.com/);
  assert.match(runbook, /IONOS DNSSEC/);
  assert.match(runbook, /already on Cloudflare nameservers/);
});

test('BullMQ 5 remains pinned to cron-parser 4.9.0', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
});

test('live probe contracts and founder media stay honest', { skip: !base }, async () => {
  const live = await fetch(`${base}/api/live`);
  assert.equal(live.status, 200);
  assert.equal(live.headers.get('cache-control'), 'no-store');
  const liveJson = await live.json();
  assert.equal(liveJson.status, 'live');
  assert.equal(typeof liveJson.timestamp, 'string');
  assert.deepEqual(Object.keys(liveJson).sort(), ['status', 'timestamp']);

  const ready = await fetch(`${base}/api/ready`);
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get('cache-control'), 'no-store');
  const readyJson = await ready.json();
  assert.equal(readyJson.status, 'ready');
  assert.equal(readyJson.database, 'healthy');
  assert.equal(typeof readyJson.timestamp, 'string');

  const health = await fetch(`${base}/api/health`);
  const healthJson = await health.json();
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /jpeg/);
});
