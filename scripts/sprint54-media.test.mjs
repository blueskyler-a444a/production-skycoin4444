import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('public pages use bundled media instead of manus-storage founder photos', () => {
  for (const path of [
    'client/src/pages/Home.tsx',
    'client/src/pages/About.tsx',
    'client/src/pages/Dashboard.tsx',
    'client/src/pages/LegendaryStatus.tsx',
  ]) {
    const source = read(path);
    assert.doesNotMatch(source, /\/manus-storage\//);
    assert.doesNotMatch(source, /images\.unsplash\.com/);
  }
  assert.match(read('client/src/pages/Home.tsx'), /LOCAL_MEDIA\.founderPortrait/);
  assert.match(read('client/src/lib/localMedia.ts'), /\/media\/founder-portrait\.svg/);
});

test('bundled media placeholders exist', () => {
  for (const file of [
    'client/public/media/founder-portrait.svg',
    'client/public/media/founder-lifestyle.svg',
    'client/public/media/photo-placeholder.svg',
    'client/public/media/hope-ai-mark.svg',
  ]) {
    assert.equal(existsSync(new URL(`../${file}`, import.meta.url)), true, file);
  }
});

test('storage proxy keeps traversal protection and local founder fallbacks', () => {
  const proxy = read('server/_core/storageProxy.ts');
  assert.match(proxy, /Invalid storage key/);
  assert.match(proxy, /skyler-tesla_b5964549\.png/);
  assert.match(proxy, /media\/founder-lifestyle\.svg/);
  assert.match(proxy, /Storage proxy not configured/);
});

test('core routes keep honest disabled or empty states', () => {
  const social = read('client/src/pages/Social.tsx');
  const messages = read('client/src/pages/Messages.tsx');
  const profile = read('client/src/pages/Profile.tsx');
  const explore = read('client/src/pages/Explore.tsx');
  const cryptoMine = read('client/src/pages/CryptoMine.tsx');
  const trump = read('client/src/pages/TrumpMining.tsx');
  const watchEarn = read('client/src/pages/WatchEarn.tsx');
  const embed = read('client/src/pages/EmbedSDK.tsx');
  const certificate = read('client/src/pages/SchoolCertificate.tsx');
  assert.match(social, /Tips off/);
  assert.match(social, /No stories yet/);
  assert.match(social, /tab === "trending"/);
  assert.doesNotMatch(messages, /coming soon/);
  assert.match(messages, /Voice calls are not available/);
  assert.match(profile, /Creator analytics are not published/);
  assert.match(profile, /useRoute\("\/profile\/:id"\)/);
  assert.doesNotMatch(profile, /\$4,280/);
  assert.match(explore, /Trending hashtags/);
  assert.match(explore, /Live streams could not load/);
  assert.match(cryptoMine, /PREVIEW/);
  assert.doesNotMatch(cryptoMine, />LIVE</);
  assert.match(trump, /SimulatedPreviewBanner/);
  assert.match(trump, /No verified TRUMP price/);
  assert.match(watchEarn, /Watch preview/);
  assert.doesNotMatch(watchEarn, /images\.unsplash\.com|skyPerMinute|Earn SKY444/);
  assert.match(embed, /Embed tools are not available/);
  assert.doesNotMatch(embed, /manus\.space|coming soon/);
  assert.match(certificate, /Certificates are not issued/);
  assert.doesNotMatch(certificate, /manus\.space|on-chain/);
});

test('active client UI no longer references manus.space or manus-storage founder photos', () => {
  for (const path of [
    'client/src/pages/Home.tsx',
    'client/src/pages/About.tsx',
    'client/src/pages/Dashboard.tsx',
    'client/src/pages/LegendaryStatus.tsx',
    'client/src/pages/EmbedSDK.tsx',
    'client/src/pages/SchoolCertificate.tsx',
    'client/src/components/AppLayout.tsx',
  ]) {
    const source = read(path);
    assert.doesNotMatch(source, /manus\.space|\/manus-storage\//);
  }
});

test('BullMQ 5 still cannot take patched cron-parser without a major upgrade', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = read('pnpm-lock.yaml');
  assert.match(pkg.dependencies.bullmq, /^\^5\./);
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
});

test('live media endpoints serve bundled placeholders without 503s', { skip: !base }, async () => {
  const portrait = await fetch(`${base}/media/founder-portrait.svg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /svg|xml|octet-stream/);

  const fallback = await fetch(`${base}/manus-storage/skyler-tesla_b5964549.png`);
  assert.equal(fallback.status, 200);
  assert.match(await fallback.text(), /Founder lifestyle placeholder/);

  const unknown = await fetch(`${base}/manus-storage/not-a-public-asset.png`);
  assert.equal(unknown.status, 503);

  const traversal = await fetch(`${base}/manus-storage/%2e%2e%2fetc/passwd`);
  assert.equal(traversal.status, 400);
});
