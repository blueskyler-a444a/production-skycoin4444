import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT63_BASE_URL || process.env.SPRINT62_BASE_URL || process.env.SPRINT61_BASE_URL || process.env.SPRINT60_BASE_URL || process.env.SPRINT59_BASE_URL || process.env.SPRINT58_BASE_URL || process.env.SPRINT57_BASE_URL || process.env.SPRINT56_BASE_URL || process.env.SPRINT55_BASE_URL || process.env.SPRINT54_BASE_URL || process.env.SPRINT52_BASE_URL || process.env.SPRINT49_BASE_URL || process.env.SPRINT48_BASE_URL;

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, files);
    else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) files.push(path);
  }
  return files;
}

test('Sprint 62 leftover routes stay fail-closed in source', () => {
  assert.match(read('client/src/pages/FreeWillDashboard.tsx'), /Unpublished/);
  assert.doesNotMatch(read('client/src/pages/FreeWillDashboard.tsx'), /\?\? 0\.67|\?\? 0\.81|\?\? 0\.74/);
  assert.match(read('client/src/pages/GlobalOperationsCenter.tsx'), /Capabilities unpublished/);
  assert.doesNotMatch(read('client/src/pages/GlobalOperationsCenter.tsx'), /Genesis Vote #001|Stakeable|Earnable|Swappable/);
  assert.match(read('client/src/pages/PowerUserTools.tsx'), /Feature flags are unpublished/);
  assert.match(read('client/src/pages/Referrals.tsx'), /\/signup\?ref=/);
  assert.match(read('client/src/pages/Referrals.tsx'), /community rewards pool/);
  assert.match(read('client/src/pages/Referrals.tsx'), /Self-referrals are blocked/);
  assert.doesNotMatch(read('client/src/pages/Referrals.tsx'), /No bonus is issued/);
  assert.match(read('client/src/pages/ComplianceCenter.tsx'), /This is not regulated KYC/);
  assert.match(read('client/src/pages/mission-control/TodaySection.tsx'), /Revenue" value="Unpublished"/);
  assert.match(read('client/src/pages/CitizenPassport.tsx'), /Staking rewards disabled/);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
});

test('Sprint 63 leftover routes, links, and APIs stay honest', () => {
  assert.match(read('client/src/App.tsx'), /path="\/analytics" component=\{Analytics\}/);
  assert.doesNotMatch(read('client/src/App.tsx'), /AnalyticsDashboard/);
  assert.match(read('client/src/pages/Analytics.tsx'), /are unpublished/);
  assert.match(read('client/src/pages/TrustSystem.tsx'), /Trust scores and audit events are unpublished/);
  assert.doesNotMatch(read('client/src/pages/TrustSystem.tsx'), /All systems normal|Avg Trust|50 SKY/);
  assert.match(read('client/src/pages/BehavioralIntelligence.tsx'), /User segments and churn figures are unpublished/);
  assert.doesNotMatch(read('client/src/pages/BehavioralIntelligence.tsx'), /count: 2450/);
  assert.match(read('client/src/pages/ProductBrain.tsx'), /Playbook effectiveness is unpublished/);
  assert.doesNotMatch(read('client/src/pages/ProductBrain.tsx'), /effectiveness: 0\.92/);
  assert.match(read('server/gamification-router.ts'), /unpublished: true/);
  assert.doesNotMatch(read('server/gamification-router.ts'), /tokens: 2500|SkyMaster|100 Tokens/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /href="\/platform-map"/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /aria-label="Search features, pages, and actions"/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /aria-label="Open notifications"/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /aria-label="Open identity"/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /navigate\("\/notifications"\)/);
  assert.doesNotMatch(read('client/src/shells/os/TopCommandBar.tsx'), /href: "\/whitepaper"|href="\/home"|\/legal\/token-sale-agreement/);
  assert.match(read('client/src/pages/HopeAI.tsx'), /getLoginUrl\(\)/);
  assert.match(read('client/src/pages/HopeAI.tsx'), /overflow-x-hidden/);
  assert.doesNotMatch(read('client/src/pages/HopeAI.tsx'), /href="\/login"/);
  assert.match(read('client/src/pages/SelfHealingInfra.tsx'), /href="\/status"/);
  assert.match(read('client/src/pages/ComplianceCenter.tsx'), /No regulated KYC timeline is published/);
  assert.doesNotMatch(read('client/src/pages/ComplianceCenter.tsx'), /1-3 business days|KYC submitted|Submit KYC Application/);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.match(read('client/src/shells/os/modes/DiscoverMode.tsx'), /No token vote is live/);
  assert.doesNotMatch(read('client/src/shells/os/modes/DiscoverMode.tsx'), /Vote #1 Passed|100 SKY4444|earn TRUMP|AI World — Live|Best crypto plays today/);
  assert.match(read('client/src/shells/os/modes/IdentityMode.tsx'), /Trust unpublished/);
  assert.doesNotMatch(read('client/src/shells/os/modes/IdentityMode.tsx'), /trustScore \?\? 87|score: 95|Send Payment/);
  assert.doesNotMatch(read('client/src/shells/os/modes/ExecuteMode.tsx'), /Pay \$20|Confirm Payment|Send Tip/);
  assert.doesNotMatch(read('client/src/shells/os/TopCommandBar.tsx'), /Learn & earn SKY444|Top earners|Your crypto wallet|Send tips to creators/);
  assert.match(read('client/src/pages/DecentralizedIdentity.tsx'), /DID records and verifiable credentials are unpublished/);
  assert.doesNotMatch(read('client/src/pages/DecentralizedIdentity.tsx'), /did:shadow:0x7f3a|KYC Level 1/);
  assert.match(read('client/src/pages/CitizenPassport.tsx'), /Citizenship tier unpublished/);
  assert.doesNotMatch(read('client/src/pages/CitizenPassport.tsx'), /LEGENDARY CITIZEN|UNLOCKED/);
  assert.doesNotMatch(read('client/src/pages/AdvancedAdminPanel.tsx'), /Alice Johnson|alice@example.com|Enable Maintenance Mode/);
  assert.doesNotMatch(read('server/routers.ts'), /stars: 444|Recommended by SKYCOIN AI|Matches your interests based on recent activity/);
  assert.match(read('client/src/pages/TrustSafetyDashboard.tsx'), /local activity heuristic/);
  assert.match(read('server/trust-safety-router.ts'), /AVG\(overallScore\)/);
  assert.match(read('server/trust-safety-router.ts'), /function queryRows/);
  assert.doesNotMatch(read('server/trust-safety-router.ts'), /AVG\(score\)|INSERT INTO trust_scores/);
  assert.match(read('client/src/shells/os/TopCommandBar.tsx'), /overflow-x-hidden/);
  assert.match(read('client/src/shells/os/OSShell.tsx'), /overflow-x-hidden/);
  assert.match(read('client/src/pages/Ecosystem.tsx'), /Valuation unpublished/);
  assert.match(read('client/src/pages/Ecosystem.tsx'), /SKYCOIN4444 is built in public/);
  assert.match(read('client/src/pages/LifeCommand.tsx'), /Rank unpublished/);
  assert.doesNotMatch(read('client/src/pages/LifeCommand.tsx'), /Joined MANIUS ecosystem|Boost Knowledge score|\+XP|LEGENDARY/);
  assert.match(read('server/trust-safety-router.ts'), /getModerationRules: adminProcedure/);
  assert.match(read('server/trust-safety-router.ts'), /toggleRule: adminProcedure/);
  assert.match(read('client/src/pages/TrustSafetyDashboard.tsx'), /require admin access/);
  assert.match(read('client/src/pages/Explore.tsx'), /Stored stream records/);
  assert.doesNotMatch(read('client/src/pages/Explore.tsx'), /Live Now|Creators streaming now/);
  assert.match(read('client/src/pages/Guilds.tsx'), /Wars disabled/);
  assert.doesNotMatch(read('client/src/pages/Guilds.tsx'), /War declared!|attackerGuildId: 1/);
  assert.match(read('client/src/pages/Charity.tsx'), /COMMUNITY CAUSES & CAMPAIGN REVIEW/);
  assert.doesNotMatch(read('client/src/pages/CharityLeaderboard.tsx'), /Diamond Donor|Platinum Donor|Gold Donor/);
  assert.match(read('client/src/pages/Streaming.tsx'), /Create stored record/);
  assert.doesNotMatch(read('client/src/pages/Streaming.tsx'), /SKY Donated Today/);
  assert.match(read('server/enterprise-router.ts'), /Token burning is disabled in this preview/);
  assert.match(read('server/routers.ts'), /Guild war wagers are disabled in this preview/);
  assert.match(read('server/routers.ts'), /Quest token rewards are disabled in this preview/);
  assert.doesNotMatch(read('server/enterprise-router.ts'), /votingPower: z\.number/);
});

test('untrusted cron cannot reach BullMQ and the lockfile stays pinned', () => {
  const lock = read('pnpm-lock.yaml');
  assert.match(lock, /bullmq@5\./);
  assert.match(lock, /cron-parser@4\.9\.0/);
  assert.doesNotMatch(lock, /cron-parser@5\./);
  assert.doesNotMatch(read('package.json'), /"bullmq": "\^6/);
  assert.match(read('server/_core/cron-expression.ts'), /cron expression list is too long/);
  assert.match(read('server/_core/heartbeat.ts'), /assertSafeCronExpression/);
  assert.match(read('server/routers.ts'), /scheduleRecurring: adminProcedure/);
  assert.match(read('server/routers.ts'), /assertSafeCronExpression/);

  const serverRoot = new URL('../server', import.meta.url);
  const offenders = walk(serverRoot.pathname).filter((file) => {
    const text = readFileSync(file, 'utf8');
    return /from ['"]bullmq['"]|require\(['"]bullmq['"]\)|from ['"]cron-parser['"]/.test(text);
  });
  assert.deepEqual(offenders, []);
});

test('journaled migrations now include supplier workflow 0013 and 0014', () => {
  const journal = read('drizzle/meta/_journal.json');
  assert.match(journal, /0013_marketplace_supplier_workflow/);
  assert.match(journal, /0014_supplier_product_submissions/);
  assert.equal(existsSync(new URL('../drizzle/0013_marketplace_supplier_workflow.sql', import.meta.url)), true);
  assert.equal(existsSync(new URL('../drizzle/0014_supplier_product_submissions.sql', import.meta.url)), true);
  assert.match(read('drizzle/schema.ts'), /marketplaceSuppliers/);
  assert.match(read('drizzle/schema.ts'), /reviewStatus/);
  assert.match(read('scripts/smoke-verify.mjs'), /SPRINT63_BASE_URL/);
  assert.match(read('GO_LIVE_RUNBOOK.md'), /0014_supplier_product_submissions/);
});

test('rewritten leftover shells stay reachable with CSP and disabled flags', { skip: !base }, async () => {
  for (const path of [
    '/free-will', '/global-ops', '/power-tools', '/referrals', '/compliance-center',
    '/analytics', '/trust-system', '/behavioral-intelligence', '/product-brain',
    '/about', '/settings', '/platform-map', '/home', '/login', '/whitepaper',
    '/videos', '/escrow', '/platform-status', '/citizen-passport',
    '/decentralized-identity', '/trust-safety', '/ecosystem', '/hope-ai',
    '/admin-advanced', '/explore', '/life-command', '/guilds', '/charity',
    '/notification-intelligence', '/streaming',
  ]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200, path);
    const csp = response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }

  const health = await fetch(`${base}/api/health`);
  const healthJson = await health.json();
  assert.equal(health.status, 200);
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);
  assert.equal(healthJson.services?.database?.status, 'healthy');

  const live = await fetch(`${base}/api/live`);
  const liveJson = await live.json();
  assert.equal(live.status, 200);
  assert.equal(live.headers.get('cache-control'), 'no-store');
  assert.equal(liveJson.status, 'live');

  const ready = await fetch(`${base}/api/ready`);
  const readyJson = await ready.json();
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get('cache-control'), 'no-store');
  assert.equal(readyJson.status, 'ready');
  assert.equal(readyJson.database, 'healthy');

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
  assert.match(portrait.headers.get('content-type') || '', /jpeg/);
});
