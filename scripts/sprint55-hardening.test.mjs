import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('live storage prefers S3-compatible configuration and keeps Forge as fallback', () => {
  const storage = read('server/storage.ts');
  const objectStorage = read('server/_core/objectStorage.ts');
  const proxy = read('server/_core/storageProxy.ts');
  const upload = read('server/_core/index.ts');
  assert.match(objectStorage, /S3_BUCKET/);
  assert.match(objectStorage, /R2_ENDPOINT/);
  assert.match(objectStorage, /@aws-sdk\/client-s3/);
  assert.match(storage, /getObjectStorageBackend\(\) === "s3"/);
  assert.match(storage, /Object storage is not configured/);
  assert.match(proxy, /getS3Object/);
  assert.match(proxy, /Storage proxy not configured/);
  assert.match(upload, /isObjectStorageConfigured/);
  assert.match(upload, /File uploads are disabled until object storage is configured/);
  assert.doesNotMatch(read('server/production-integrations.ts'), /Live uploads go through server\/production-integrations/);
  assert.match(read('server/production-integrations.ts'), /In-memory mock used by unit tests/);
});

test('env templates and runbook document exact object-storage and Railway source status', () => {
  for (const path of ['.env.example', '.env.production.example', '.env.staging.example', '.env.railway.staging.example']) {
    const source = read(path);
    assert.match(source, /S3_BUCKET=/);
    assert.match(source, /S3_ACCESS_KEY_ID=/);
    assert.match(source, /S3_SECRET_ACCESS_KEY=/);
    assert.match(source, /S3_ENDPOINT=/);
    assert.match(source, /R2_BUCKET=/);
    assert.doesNotMatch(source, /S3_SECRET_ACCESS_KEY=.+/);
  }
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /blueskyler-a444a\/production-skycoin4444@main/);
  assert.match(runbook, /staging\.skycoin4444\.com/);
  assert.match(runbook, /skycoin4444-web-production\.up\.railway\.app/);
  assert.match(runbook, /67e1548/);
  assert.match(runbook, /IONOS/);
  assert.match(runbook, /Cloudflare nameserver/);
  assert.match(runbook, /\/api\/live/);
  assert.match(runbook, /\/api\/ready/);
  assert.doesNotMatch(runbook, /Railway web service is provisioned but not deployed|undeployed web service/);
  assert.match(runbook, /S3_FORCE_PATH_STYLE/);
  assert.match(runbook, /cloudflarestorage\.com/);
});

test('high-visibility leftover modules present honest disabled or unpublished states', () => {
  assert.match(read('client/src/pages/EarnHub.tsx'), /Earn preview/);
  assert.doesNotMatch(read('client/src/pages/EarnHub.tsx'), /APY_BY_TIER|YIELD_POOLS|REWARD_HISTORY_MOCK/);
  assert.match(read('client/src/pages/WhaleMonitor.tsx'), /No live large-transaction feed/);
  assert.doesNotMatch(read('client/src/pages/WhaleMonitor.tsx'), /SEED_TXS|0x4444/);
  assert.match(read('client/src/pages/Farming.tsx'), /Yield products are disabled/);
  assert.doesNotMatch(read('client/src/pages/Farming.tsx'), /42\.5|\$2\.1M/);
  assert.match(read('client/src/pages/YieldFarming.tsx'), /Yield products are disabled/);
  assert.match(read('client/src/pages/CreatorSpotlight.tsx'), /unpublished/);
  assert.doesNotMatch(read('client/src/pages/CreatorSpotlight.tsx'), /142800|isLive|liveViewers/);
  assert.match(read('client/src/pages/ActionPanel.tsx'), /Payments and tips are disabled/);
  assert.match(read('client/src/pages/AnomalyDetection.tsx'), /unpublished/);
  assert.doesNotMatch(read('client/src/pages/AnomalyDetection.tsx'), /LIVE — Processing/);
  assert.match(read('client/src/pages/VideoArea.tsx'), /Hosted video is unpublished/);
  assert.doesNotMatch(read('client/src/pages/VideoArea.tsx'), /picsum\.photos|coming soon/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Unpublished/);
  assert.doesNotMatch(read('client/src/pages/Marketplace.tsx'), /\$2\.4M|1,247|Order placed/);
  assert.match(read('client/src/pages/Arcade.tsx'), /Wagering disabled/);
  assert.doesNotMatch(read('client/src/pages/Arcade.tsx'), /earn tokens|SKY444 Wagering/);
  assert.match(read('client/src/pages/Referrals.tsx'), /PGP Referral/);
  assert.match(read('client/src/pages/Referrals.tsx'), /community rewards pool/);
  assert.doesNotMatch(read('client/src/pages/Referrals.tsx'), /Referral rewards are disabled/);
  assert.match(read('client/src/pages/CryptoMine.tsx'), /SimulatedPreviewBanner|HonestPreviewPage/);
  assert.match(read('server/dhgate-router.ts'), /Checkout is unavailable: supplier ordering, payment authorization, and fulfillment are not connected and verified|Marketplace orders are disabled/);
  assert.match(read('server/dhgate-router.ts'), /\/media\/photo-placeholder\.svg/);
  assert.doesNotMatch(read('server/dhgate-engine.ts'), /images\.unsplash\.com/);
  assert.match(read('server/dhgate-engine.ts'), /export const DHGATE_PRODUCTS: DHgateProduct\[\] = \[\]/);
  assert.match(read('server/dhgate-engine.ts'), /export const DHGATE_REVIEWS: DHgateReview\[\] = \[\]/);
  assert.doesNotMatch(read('server/dhgate-engine.ts'), /Designer Tote Bag|Sarah M\.|soldCount: 15420/);
});

test('BullMQ 5 still cannot take patched cron-parser without a major upgrade', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = read('pnpm-lock.yaml');
  assert.match(pkg.dependencies.bullmq, /^\^5\./);
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
});

test('live public media and upload gates stay honest when storage is unset', { skip: !base }, async () => {
  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 200);
  const healthJson = await health.json();
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);
  assert.equal(healthJson.objectStorageConfigured, false);
  assert.equal(healthJson.services.objectStorage.backend, 'none');

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /jpeg|jpg|octet-stream/);

  const fallback = await fetch(`${base}/manus-storage/skyler-tesla_b5964549.png`);
  assert.equal(fallback.status, 200);

  const unknown = await fetch(`${base}/manus-storage/not-a-public-asset.png`);
  assert.equal(unknown.status, 503);

  const traversal = await fetch(`${base}/manus-storage/%2e%2e%2fetc/passwd`);
  assert.equal(traversal.status, 400);

  const upload = await fetch(`${base}/api/upload`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ filename: 'x.txt', data: 'Zg==', contentType: 'text/plain' }),
  });
  assert.equal(upload.status, 401);
});
