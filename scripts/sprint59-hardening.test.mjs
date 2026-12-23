import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT59_BASE_URL || process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('mining, leftover demo modules, and remaining invented catalogs stay honest', () => {
  const mining = read('client/src/pages/Mining.tsx');
  assert.match(mining, /Rewards disabled/);
  assert.match(mining, /Mining rewards are disabled/);
  assert.doesNotMatch(mining, /Your Balance|Today Mined|SKY444 mined|hashRate|todayMined/);

  const leftovers = {
    'client/src/pages/TeamWorkspace.tsx': /Team workspace is unpublished/,
    'client/src/pages/SignUpFlow.tsx': /Signup bonuses are disabled/,
    'client/src/pages/AmbientFeed.tsx': /Ambient feed is unpublished/,
    'client/src/pages/MultiCryptoMine.tsx': /Multi-coin mining is disabled/,
    'client/src/pages/VestingSchedule.tsx': /Token vesting is unpublished/,
    'client/src/pages/AdminOrders.tsx': /Admin orders are unpublished/,
    'client/src/pages/Profitability.tsx': /Revenue figures are unpublished/,
    'client/src/pages/GTMStrategy.tsx': /Go-to-market figures are unpublished/,
    'client/src/pages/EconomicLayer.tsx': /Economic ledger is disabled/,
    'client/src/pages/ProfileWallet.tsx': /Profile wallet balances are disabled/,
    'client/src/pages/CryptoHub.tsx': /CryptoHub trading and mining are disabled/,
  };
  for (const [path, pattern] of Object.entries(leftovers)) {
    const source = read(path);
    assert.match(source, pattern, path);
    assert.match(source, /HonestPreviewPage/, path);
    assert.doesNotMatch(source, /DEMO_CHANNELS|MOCK_POSTS|ONLY \{spotsLeft\}|CryptoKing_X|\$420K|1_000_000_000|Claim Bonus/, path);
  }

  assert.doesNotMatch(read('client/src/pages/Marketplace.tsx'), /FEATURED_ITEMS|Cyber Samurai #0001|DHgateTabContent|Sign In to Buy|trpc\.dhgate/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /SUPER_SHOP_CATALOG|super-shop-catalog|shopCatalog/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Search SKU, vendor, or tag/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Checkout fail-closed|Checkout disabled/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Production checkout stays fail-closed/);
  assert.doesNotMatch(read('client/src/components/StoriesBar.tsx'), /crypto_king|defi_queen|DEMO_STORIES/);
  assert.match(read('client/src/components/StoriesBar.tsx'), /No stored stories are published/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /Mining rewards are disabled/);
  assert.doesNotMatch(read('client/src/shells/os/TopCommandBar.tsx'), /Proof-of-engagement mining|CPU proof-of-engagement/);
  assert.doesNotMatch(read('client/src/pages/CryptoHub.tsx'), /hashRate|Start mining|BASE_PRICES/);
  assert.match(read('server/economic-router.ts'), /balance: 0, totalEarned: 0/);
  assert.doesNotMatch(read('server/economic-router.ts'), /balance: 100, totalEarned: 0/);
  assert.match(read('client/src/pages/LanguagePartnerDiscovery.tsx'), /LanguageExchangeNav/);
  assert.match(read('client/src/pages/SystemStatus.tsx'), /\/api\/live/);
  assert.match(read('client/src/pages/SystemStatus.tsx'), /\/api\/ready/);
  assert.match(read('client/src/pages/KnowledgeBase.tsx'), /No ICO, presale, whitelist, or public token offering is open/);
});

test('BullMQ 5 remains pinned to cron-parser 4.9.0', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
  assert.doesNotMatch(read('package.json'), /"bullmq": "\^6/);
});

test('smoke, runbook, and post-DNS assets cover mining and probe contracts', () => {
  assert.equal(existsSync(new URL('../scripts/smoke-verify.mjs', import.meta.url)), true);
  assert.equal(existsSync(new URL('../scripts/post-dns-check.sh', import.meta.url)), true);
  const smoke = read('scripts/smoke-verify.mjs');
  assert.match(smoke, /\/mining/);
  assert.match(smoke, /\/vesting/);
  assert.match(smoke, /\/admin-orders/);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /Rewards disabled/);
  assert.match(runbook, /language-partners/);
  const monitor = read('deploy/monitoring/README.md');
  assert.match(monitor, /scripts\/post-dns-check\.sh/);
  assert.match(monitor, /\/api\/live/);
  assert.match(read('scripts/post-dns-check.sh'), /skycoin4444.com\/api\/live/);
  assert.doesNotMatch(read('scripts/post-dns-check.sh'), /nsupdate|cloudflare.*nameserver/i);
});

test('rewritten mining and leftover shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of ['/mining', '/signup', '/system-status', '/vesting', '/admin-orders', '/profitability', '/profile-wallet', '/language-partners', '/webhooks']) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200, path);
    const csp = response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }

  const health = await fetch(`${base}/api/health`);
  const healthJson = await health.json();
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);

  const live = await fetch(`${base}/api/live`);
  assert.equal(live.status, 200);
  assert.equal(live.headers.get('cache-control'), 'no-store');

  const ready = await fetch(`${base}/api/ready`);
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get('cache-control'), 'no-store');

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /jpeg/);
});
