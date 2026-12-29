import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT61_BASE_URL || process.env.SPRINT60_BASE_URL || process.env.SPRINT59_BASE_URL || process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('remaining live leftover mocks now present honest unpublished or disabled states', () => {
  const leftovers = {
    'client/src/pages/GovernanceWizard.tsx': /Proposal submission is unpublished/,
    'client/src/pages/Retention.tsx': /Streak rewards are unpublished/,
    'client/src/pages/CreateDrop.tsx': /Exclusive drops are disabled/,
    'client/src/pages/UnifiedFeed.tsx': /Unified feed posts are unpublished/,
    'client/src/pages/Pricing.tsx': /Plan prices are unpublished/,
    'client/src/pages/EnterpriseAPI.tsx': /Enterprise API pricing is unpublished/,
    'client/src/pages/Phase2to4Dashboard.tsx': /Intelligence figures are unpublished/,
    'client/src/pages/SecurityCompliance.tsx': /Compliance telemetry is unpublished/,
  };
  for (const [path, pattern] of Object.entries(leftovers)) {
    const source = read(path);
    assert.match(source, pattern, path);
    assert.match(source, /HonestPreviewPage/, path);
    assert.doesNotMatch(source, /2,500 SKY444|10 SKY444|Launch Exclusive Drop|dhgate\.official|\$9\.99|\$500\/month|\$79\/mo|user_4412|payment\.execute/, path);
  }

  assert.match(read('client/src/App.tsx'), /path="\/retention" component=\{Retention\}/);
  assert.match(read('client/src/App.tsx'), /path="\/governance-wizard" component=\{GovernanceWizard\}/);
  assert.match(read('client/src/App.tsx'), /path="\/create\/drop" component=\{CreateDrop\}/);
  assert.match(read('client/src/pages/CreatorDashboard.tsx'), /Earnings stay unpublished/);
  assert.doesNotMatch(read('client/src/pages/CreatorDashboard.tsx'), /5 SKY444\/mo|Accept SKY444 Tips|1 SKY444/);
  assert.match(read('client/src/pages/Streaming.tsx'), /TipButton/);
  assert.doesNotMatch(read('client/src/pages/Streaming.tsx'), /Donated \$\{donateAmount\} SKY444/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /SKY444T/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Checkout fail-closed|Checkout disabled/);
  assert.doesNotMatch(read('client/src/pages/Marketplace.tsx'), /Price \(SKY444\)/);
  assert.match(read('client/src/pages/OrderHistory.tsx'), /Amount unpublished/);
  assert.doesNotMatch(read('client/src/pages/OrderHistory.tsx'), /SKY444|K SKY/);
  assert.match(read('client/src/pages/Charity.tsx'), /Donation processing is not connected/);
  assert.doesNotMatch(read('client/src/pages/Charity.tsx'), /SKY444 raised|Recorded SKY444/);
  assert.match(read('client/src/pages/CharityLeaderboard.tsx'), /Donations disabled/);
  assert.doesNotMatch(read('client/src/pages/CharityLeaderboard.tsx'), /Donate Now|SKY444 raised/);
  assert.match(read('client/src/pages/CommunityCreate.tsx'), /Disabled while financial features are off/);
  assert.doesNotMatch(read('client/src/pages/CommunityCreate.tsx'), /Requires SKY444 tokens to join/);
  assert.match(read('client/src/pages/ComplianceCenter.tsx'), /Basic review/);
  assert.doesNotMatch(read('client/src/pages/ComplianceCenter.tsx'), /up to \$10K\/day/);
  assert.match(read('client/src/pages/Ecosystem.tsx'), /Valuation unpublished/);
  assert.match(read('client/src/pages/Ecosystem.tsx'), /Token voting is unpublished/);
  assert.match(read('client/src/pages/Ecosystem.tsx'), /disabled features labeled/);
  assert.doesNotMatch(read('client/src/pages/Ecosystem.tsx'), /\$2M–\$5M\+|Every feature is live and connected/);
  assert.match(read('client/src/pages/KnowledgeBase.tsx'), /No ICO, presale, whitelist, or public token offering is open/);
  assert.match(read('client/src/pages/Mining.tsx'), /Rewards disabled/);
  assert.match(read('client/src/pages/TwoFactorSetup.tsx'), /authenticator app/);
  assert.match(read('client/src/pages/TwoFactorSetup.tsx'), /private keys stay in the browser/);
  assert.doesNotMatch(read('client/src/pages/TwoFactorSetup.tsx'), /JBSWY3DPEHPK3PXP|2FA code verified|2FA Enabled/);
  assert.match(read('client/src/pages/AIMarketAgents.tsx'), /Market signals are unpublished/);
  assert.doesNotMatch(read('client/src/pages/AIMarketAgents.tsx'), /5 AGENTS ACTIVE|Live Signals|Live market intelligence/);
  assert.match(read('client/src/pages/BlockchainCustody.tsx'), /On-chain custody is disabled/);
  assert.match(read('client/src/pages/TournamentBracket.tsx'), /Tournament prizes are unpublished/);
  assert.doesNotMatch(read('client/src/pages/TournamentBracket.tsx'), /Compete & Win SKY444/);
  assert.match(read('client/src/pages/Settings.tsx'), /Email accounts can enable an authenticator app/);
  assert.doesNotMatch(read('client/src/pages/Settings.tsx'), /Chrome on macOS|0x\$\{user\.id/);
  assert.match(read('client/src/pages/CharityLeaderboard.tsx'), /Browse campaigns/);
  assert.doesNotMatch(read('client/src/pages/CharityLeaderboard.tsx'), /Start donating/);
  assert.match(read('client/src/pages/Streaming.tsx'), /SKY444T tips split 85\/10\/5/);
  assert.doesNotMatch(read('client/src/pages/Streaming.tsx'), /Stream settings saved/);
  assert.match(read('client/src/pages/mission-control/MarketplaceSection.tsx'), /Purchases disabled/);
  assert.doesNotMatch(read('client/src/pages/mission-control/MarketplaceSection.tsx'), /Payment settles instantly in SKY444/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /Authenticator enrollment is unpublished/);
  assert.doesNotMatch(read('client/src/pages/PlatformMap.tsx'), /Swap tokens instantly|Vote on proposals with SKY444/);
  assert.match(read('client/src/pages/CitizenPassport.tsx'), /Verification unpublished/);
  assert.doesNotMatch(read('client/src/pages/FreeWillDashboard.tsx'), /Trader", value: 88|optimizationScore as number\) \?\? 0\.72/);
});

test('payment helpers stay fail-closed and do not invent receipts or history', () => {
  const source = read('server/payment-integration.ts');
  assert.match(source, /Payments are disabled in this preview/);
  assert.match(source, /async getPaymentHistory/);
  assert.match(source, /return \[\]/);
  assert.doesNotMatch(source, /txn_stripe_abc123|Math\.random\(\)|99\.99|etherscan\.io|verified: true/);
  assert.match(read('server/simulation-router.ts'), /Synthetic persona posts are disabled/);
  assert.match(read('server/simulation-router.ts'), /AI persona post generation is disabled/);
  assert.match(read('server/security-compliance-upgrades.ts'), /Authenticator enrollment is unpublished/);
  assert.doesNotMatch(read('server/security-compliance-upgrades.ts'), /JBSWY3DPEBLW64TMMQ|192\.168\.1\.1|SOC2/);
  assert.match(read('server/ai-market-router.ts'), /AI market cycles are disabled/);
  assert.match(read('server/blockchain-router.ts'), /On-chain custody is disabled/);
  assert.match(read('server/intelligence-router.ts'), /SKY444 marketplace purchases are disabled/);
});

test('BullMQ 5 remains pinned to cron-parser 4.9.0', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
  assert.doesNotMatch(read('package.json'), /"bullmq": "\^6/);
});

test('runbook, monitoring, and smoke assets record the connected Railway hosts', () => {
  assert.equal(existsSync(new URL('../scripts/smoke-verify.mjs', import.meta.url)), true);
  const runbook = read('GO_LIVE_RUNBOOK.md');
  assert.match(runbook, /blueskyler-a444a\/production-skycoin4444@main/);
  assert.match(runbook, /67e1548/);
  assert.match(runbook, /\/retention/);
  assert.match(runbook, /\/governance-wizard/);
  assert.match(runbook, /\/create\/drop/);
  assert.match(runbook, /\/2fa/);
  assert.match(runbook, /\/ai-market-agents/);
  assert.match(runbook, /\/blockchain-custody/);
  const monitor = read('deploy/monitoring/README.md');
  assert.match(monitor, /staging\.skycoin4444\.com/);
  assert.match(monitor, /skycoin4444-web-production\.up\.railway\.app/);
  assert.match(monitor, /\/api\/live/);
  assert.match(monitor, /\/api\/ready/);
  assert.match(read('scripts/smoke-verify.mjs'), /SPRINT61_BASE_URL/);
  assert.match(read('scripts/smoke-verify.mjs'), /\/retention/);
  assert.match(read('scripts/smoke-verify.mjs'), /\/governance-wizard/);
  assert.match(read('scripts/smoke-verify.mjs'), /\/create\/drop/);
});

test('rewritten leftover shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of ['/retention', '/governance-wizard', '/create/drop', '/creator', '/charity', '/charity-leaderboard', '/communities/create', '/ai-persona-feed', '/ecosystem', '/about', '/mining', '/2fa', '/ai-market-agents', '/blockchain-custody', '/tournament-bracket', '/settings', '/platform-map']) {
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
