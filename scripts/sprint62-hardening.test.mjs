import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT62_BASE_URL || process.env.SPRINT61_BASE_URL || process.env.SPRINT60_BASE_URL || process.env.SPRINT59_BASE_URL || process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

test('remaining live leftover mocks now present honest unpublished or disabled states', () => {
  assert.match(read('client/src/pages/FreeWillDashboard.tsx'), /Participation Rate/);
  assert.match(read('client/src/pages/FreeWillDashboard.tsx'), /Unpublished/);
  assert.doesNotMatch(read('client/src/pages/FreeWillDashboard.tsx'), /\?\? 0\.67|\?\? 0\.81|\?\? 0\.74/);
  assert.match(read('server/governance-engine-v2.ts'), /avgParticipation: 0/);
  assert.doesNotMatch(read('server/governance-engine-v2.ts'), /avgParticipation: 85/);
  assert.match(read('client/src/pages/GlobalOperationsCenter.tsx'), /Capabilities unpublished/);
  assert.match(read('client/src/pages/GlobalOperationsCenter.tsx'), /Regional activity stays unpublished/);
  assert.doesNotMatch(read('client/src/pages/GlobalOperationsCenter.tsx'), /Genesis Vote #001|Stakeable|Earnable|Swappable/);
  assert.match(read('server/goc-router.ts'), /ENABLE_FINANCIAL_FEATURES !== "true"\) return \[\]/);
  assert.match(read('client/src/pages/PowerUserTools.tsx'), /Feature flags are unpublished/);
  assert.match(read('client/src/pages/PowerUserTools.tsx'), /Account export is unpublished/);
  assert.doesNotMatch(read('client/src/pages/PowerUserTools.tsx'), /FEATURE_FLAGS|shadowchat-export|Beta DM Encryption/);
  assert.match(read('client/src/pages/Dashboard.tsx'), /aria-label="Open notifications"/);
  assert.doesNotMatch(read('client/src/pages/Dashboard.tsx'), />3</);
  assert.match(read('client/src/pages/Referrals.tsx'), /\/signup\?ref=/);
  assert.match(read('client/src/pages/Referrals.tsx'), /community rewards pool/);
  assert.match(read('client/src/pages/Referrals.tsx'), /Self-referrals are blocked/);
  assert.doesNotMatch(read('client/src/pages/Referrals.tsx'), /\/join\?ref=|you both get a bonus|No bonus is issued/);
  assert.match(read('client/src/components/MobileBottomNav.tsx'), /More \/ All/);
  assert.match(read('client/src/lib/navRegistry.ts'), /path: "\/boards"/);
  assert.match(read('client/src/App.tsx'), /path="\/staking"/);
  assert.match(read('client/src/pages/StakingPortal.tsx'), /Staking is disabled/);
  assert.match(read('client/src/App.tsx'), /path="\/join"/);
  assert.match(read('client/src/App.tsx'), /path="\/charity-analytics"/);
  assert.match(read('client/src/pages/PlatformMap.tsx'), /href: "\/charity"/);
  assert.doesNotMatch(read('client/src/pages/PlatformMap.tsx'), /\/charity-analytics/);
  assert.match(read('client/src/pages/ComplianceCenter.tsx'), /This is not regulated KYC/);
  assert.doesNotMatch(read('client/src/pages/ComplianceCenter.tsx'), /Identity Verified/);
  assert.match(read('client/src/pages/AIToolsHub.tsx'), /entry signals stay unpublished/);
  assert.doesNotMatch(read('client/src/pages/Arcade.tsx'), /Compete for prizes|Spin to win/);
  assert.match(read('client/src/pages/mission-control/TodaySection.tsx'), /Revenue" value="Unpublished"/);
  assert.match(read('client/src/pages/CitizenPassport.tsx'), /Join date unpublished/);
  assert.match(read('client/src/pages/CitizenPassport.tsx'), /Staking rewards disabled/);
  assert.doesNotMatch(read('client/src/pages/CitizenPassport.tsx'), /Genesis Citizen|Earn Passive Staking Rewards/);
  assert.match(read('client/src/pages/Leaderboard.tsx'), /Earnings stay unpublished/);
  assert.doesNotMatch(read('client/src/pages/Leaderboard.tsx'), /Top creators, earners/);
  assert.match(read('client/src/pages/Leaderboards.tsx'), /Earnings unpublished/);
  assert.doesNotMatch(read('client/src/pages/Leaderboards.tsx'), /toFixed\(2\)\} SKY/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /Swaps are disabled/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /Staking rewards are disabled/);
  assert.doesNotMatch(read('client/src/shells/os/TopCommandBar.tsx'), /Swap tokens instantly|Earn staking rewards|Compete & win prizes|Invite & earn/);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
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
  assert.match(runbook, /\/free-will/);
  assert.match(runbook, /\/global-ops/);
  assert.match(runbook, /\/power-tools/);
  const monitor = read('deploy/monitoring/README.md');
  assert.match(monitor, /staging\.skycoin4444\.com/);
  assert.match(monitor, /skycoin4444-web-production\.up\.railway\.app/);
  assert.match(monitor, /67e1548/);
  assert.match(read('scripts/smoke-verify.mjs'), /SPRINT62_BASE_URL/);
  assert.match(read('scripts/smoke-verify.mjs'), /\/free-will/);
  assert.match(read('scripts/smoke-verify.mjs'), /\/global-ops/);
  assert.match(read('scripts/smoke-verify.mjs'), /\/power-tools/);
});

test('rewritten leftover shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of ['/free-will', '/global-ops', '/power-tools', '/referrals', '/compliance-center', '/ai-tools', '/arcade', '/citizen-passport', '/leaderboard', '/dashboard', '/earn', '/about', '/settings', '/platform-map']) {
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
