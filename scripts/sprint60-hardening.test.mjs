import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT60_BASE_URL || process.env.SPRINT59_BASE_URL || process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('unused seed catalogs stay quarantined and empty', () => {
  const engine = read('server/dhgate-engine.ts');
  assert.match(engine, /export const DHGATE_PRODUCTS: DHgateProduct\[\] = \[\]/);
  assert.match(engine, /export const DHGATE_REVIEWS: DHgateReview\[\] = \[\]/);
  assert.doesNotMatch(engine, /Designer Tote Bag|Sarah M\.|soldCount: 15420|affiliateUrl: "https:\/\/www\.dhgate\.com/);
  assert.doesNotMatch(read('server/routers.ts'), /from "\.\/dhgate-engine"/);
  assert.doesNotMatch(read('server/routers.ts'), /from "\.\/real-ai-engine-v2"/);
  assert.match(read('server/real-ai-engine-v2.ts'), /does not invent feedback scores/);
  assert.doesNotMatch(read('server/real-ai-engine-v2.ts'), /\$2\.4M|1,247 total feedback|Ticket ID/);
  assert.match(read('client/src/core/personas/personaEngine.ts'), /export const SEED_PERSONAS: Persona\[\] = \[\]/);
  assert.doesNotMatch(read('client/src/core/personas/personaEngine.ts'), /persona_skyler|followerCount: 42000/);
  assert.match(read('server/cipher-defi-engine.ts'), /Quarantined unused Cipher DeFi seed catalog/);
  assert.match(read('server/cipher-defi-engine.ts'), /export const YIELD_FARMS: YieldFarm\[\] = \[\]/);
  assert.doesNotMatch(read('server/cipher-defi-engine.ts'), /apy: 142\.5|sky444Balance: 15000000|price: 0\.50/);
  assert.match(read('server/blockchain-web3-engine.ts'), /Quarantined unused Web3 seed catalog/);
  assert.doesNotMatch(read('server/blockchain-web3-engine.ts'), /price: 0\.50|tvl: 50000000|Allocate \$10M/);
  assert.match(read('server/price-feed.ts'), /no invented fallback prices are published/);
  assert.doesNotMatch(read('server/price-feed.ts'), /0\.0888|current_price: 69420|SKY444 simulated/);
  assert.match(read('client/src/components/AchievementToast.tsx'), /export const SAMPLE_ACHIEVEMENTS: Achievement\[\] = \[\]/);
});

test('live leftover mock routes now present honest unpublished or disabled states', () => {
  assert.match(read('client/src/App.tsx'), /path="\/sky-school" component=\{SkySchool\}/);
  assert.match(read('client/src/App.tsx'), /path="\/school"/);
  assert.match(read('client/src/App.tsx'), /Redirect to="\/sky-school"/);
  assert.match(read('client/src/pages/School.tsx'), /export \{ default \} from "\.\/SkySchool"/);
  assert.match(read('client/src/pages/SkySchool.tsx'), /Five tracks\. Real lessons\. Mastery badges/);
  assert.doesNotMatch(read('client/src/pages/School.tsx'), /231K|Alex Chen|8\.4M/);

  const leftovers = {
    'client/src/pages/CRM.tsx': /CRM pipeline is unpublished/,
    'client/src/pages/AuditLog.tsx': /Audit events are unpublished/,
    'client/src/pages/AgentsDashboard.tsx': /Autonomous agent activity is unpublished/,
    'client/src/pages/AntiSurveillance.tsx': /Tracker scans are unpublished/,
    'client/src/pages/BookPage.tsx': /Book waitlist and endorsements are unpublished/,
    'client/src/pages/CivilizationSimulator.tsx': /Civilization simulation is unpublished/,
    'client/src/pages/CreatorOnboarding.tsx': /Creator payouts and audience claims are disabled/,
    'client/src/pages/Learning.tsx': /Lesson rewards are disabled/,
    'client/src/pages/FeedbackHub.tsx': /Feedback records are unpublished/,
    'client/src/pages/CompetitiveRadar.tsx': /Market-share figures are unpublished/,
    'client/src/pages/SchoolQuiz.tsx': /Assessments are not enabled/,
    'client/src/pages/Economics.tsx': /Token economics are unpublished/,
    'client/src/pages/TokenDashboard.tsx': /Token supply and allocation are unpublished/,
    'client/src/pages/AITrading.tsx': /AI trading is disabled/,
    'client/src/pages/CrossChainInterop.tsx': /Cross-chain bridges are disabled/,
    'client/src/pages/UnifiedPaymentLedger.tsx': /Payment ledger totals are unpublished/,
    'client/src/pages/DeveloperMarketplace.tsx': /Developer asset listings are unpublished/,
    'client/src/pages/GhostMode.tsx': /Ghost Mode is unpublished/,
    'client/src/pages/PrivacyVault.tsx': /Privacy vault tools are unpublished/,
    'client/src/pages/NotificationsHub.tsx': /Notification hub alerts are unpublished/,
  };
  for (const [path, pattern] of Object.entries(leftovers)) {
    const source = read(path);
    assert.match(source, pattern, path);
    assert.match(source, /HonestPreviewPage/, path);
    assert.doesNotMatch(source, /Alex Chen|FEATURED_AGENTS|SCAN_RESULTS|ENDORSEMENTS|MY_COURSES|\+200 XP|67\.3%|\$1,740|Total TVL|Shadow Walker|you are now invisible|3 high-risk exposures/, path);
  }
  assert.match(read('client/src/pages/SchoolDashboard.tsx'), /Learning dashboard/);
  assert.match(read('client/src/pages/SchoolDashboard.tsx'), /skySchoolLte\.catalog/);
  assert.match(read('client/src/pages/SchoolDashboard.tsx'), /Continue lesson/);

  assert.match(read('client/src/pages/CreateArticle.tsx'), /Monetization disabled/);
  assert.doesNotMatch(read('client/src/pages/CreateArticle.tsx'), /Earn SKY444 from tips/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /Curriculum outlines; rewards are disabled/);
  assert.match(read('client/src/pages/KnowledgeBase.tsx'), /No ICO, presale, whitelist, or public token offering is open/);
  assert.match(read('client/src/pages/Mining.tsx'), /Rewards disabled/);
});

test('live invented commerce, analytics, token, and ICO figures stay unpublished', () => {
  assert.match(read('server/commerce-marketplace-upgrades.ts'), /status: "unavailable"/);
  assert.match(read('server/commerce-marketplace-upgrades.ts'), /not connected to a verified production service/);
  assert.doesNotMatch(read('server/commerce-marketplace-upgrades.ts'), /BTC: 67420|rating: 4\.8|Math\.random\(\) \* 1000/);
  assert.match(read('server/analytics-intelligence-upgrades.ts'), /Analytics intelligence figures are unpublished/);
  assert.doesNotMatch(read('server/analytics-intelligence-upgrades.ts'), /Math\.random\(\) \* 100000/);
  assert.match(read('server/bonus-features-100plus.ts'), /No invented balances, trading signals, or operating metrics are published/);
  assert.doesNotMatch(read('server/bonus-features-100plus.ts'), /bought 1000 BTC|Math\.random\(\) \* 100000000/);
  assert.match(read('server/db.ts'), /status: "unpublished"/);
  assert.doesNotMatch(read('server/db.ts'), /const totalSupply = 1000000000/);
  assert.match(read('server/defi-engine.ts'), /Seed liquidity pools stay empty/);
  assert.doesNotMatch(read('server/defi-engine.ts'), /apy: 45\.2|currentPrice = 0\.05/);
  assert.match(read('server/ico-economics-engine.ts'), /No ICO, presale, whitelist, or public token offering is open/);
  assert.match(read('server/routers.ts'), /if \(!isFinancialMasterOverride\(\)\) return \[\]/);
  assert.match(read('server/routers.ts'), /NFT minting is disabled in this preview/);
  assert.match(read('server/routers.ts'), /Yield farming is disabled in this preview/);
  assert.doesNotMatch(read('server/price-feed.ts'), /using fallback/);
});

test('BullMQ 5 remains pinned to cron-parser 4.9.0', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
  assert.doesNotMatch(read('package.json'), /"bullmq": "\^6/);
});

test('smoke, runbook, monitoring, and post-DNS assets stay ready for operator execution', () => {
  assert.equal(existsSync(new URL('../scripts/smoke-verify.mjs', import.meta.url)), true);
  assert.equal(existsSync(new URL('../scripts/post-dns-check.sh', import.meta.url)), true);
  const smoke = read('scripts/smoke-verify.mjs');
  assert.match(smoke, /\/school/);
  assert.match(smoke, /\/crm/);
  assert.match(smoke, /\/audit-log/);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /node dist\/migrate\.js/);
  assert.match(runbook, /S3_BUCKET/);
  const monitor = read('deploy/monitoring/README.md');
  assert.match(monitor, /\/api\/live/);
  assert.match(monitor, /\/api\/ready/);
  assert.match(monitor, /Cache-Control: no-store/);
  assert.match(read('scripts/post-dns-check.sh'), /skycoin4444.com\/api\/live/);
  assert.doesNotMatch(read('scripts/post-dns-check.sh'), /nsupdate|cloudflare.*nameserver/i);
  assert.match(read('server/storage.ts'), /S3-compatible storage, including Cloudflare R2/);
});

test('rewritten leftover shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of ['/school', '/crm', '/audit-log', '/agents', '/learning', '/economics', '/book', '/token', '/ai-trading', '/cross-chain', '/about', '/mining', '/privacy', '/ghost-mode']) {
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
