import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const index = readFileSync(new URL('../server/_core/index.ts', import.meta.url), 'utf8');
const headers = readFileSync(new URL('../server/_core/security-headers.ts', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const cookies = readFileSync(new URL('../server/_core/cookies.ts', import.meta.url), 'utf8');
const pgp = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');

test('production server enables a reviewed content security policy', () => {
  assert.match(index, /securityHeaders/);
  assert.doesNotMatch(index, /contentSecurityPolicy: false/);
  assert.match(headers, /scriptSrc: \["'self'"/);
  assert.match(headers, /objectSrc: \["'none'"\]/);
  assert.match(headers, /frameAncestors: \["'none'"\]/);
  assert.match(headers, /sha256/);
  assert.match(headers, /NODE_ENV === "production"/);
});

test('lint is a real package and CI gate', () => {
  assert.equal(pkg.scripts.lint, 'eslint . --max-warnings=0');
  assert.match(workflow, /pnpm lint/);
  assert.equal(existsSync(new URL('../eslint.config.js', import.meta.url)), true);
});

test('database verification and backup drill scripts exist', () => {
  assert.equal(existsSync(new URL('../scripts/db-verify.sh', import.meta.url)), true);
  assert.equal(existsSync(new URL('../scripts/db-backup-restore-drill.sh', import.meta.url)), true);
  const journal = readFileSync(new URL('../drizzle/meta/_journal.json', import.meta.url), 'utf8');
  assert.match(journal, /0011_schema_gap_after_0010/);
  assert.match(journal, /0012_schema_extended_tables/);
  for (const file of ['0008_pgp_identity_auth.sql', '0009_charity_campaign_review_workflow.sql', '0010_moderation_appeals_and_snapshots.sql', '0011_schema_gap_after_0010.sql']) {
    const sql = readFileSync(new URL(`../drizzle/${file}`, import.meta.url), 'utf8');
    assert.match(sql, /--> statement-breakpoint/);
  }
});

test('admin metrics and cache stats require authentication', () => {
  assert.match(index, /app\.get\("\/api\/cache-stats"/);
  assert.match(index, /app\.get\("\/api\/metrics"/);
  const metrics = index.slice(index.indexOf('app.get("/api/metrics"'), index.indexOf('app.post("/api/stripe/webhook"'));
  assert.match(metrics, /requireAdmin/);
  const cache = index.slice(index.indexOf('app.get("/api/cache-stats"'), index.indexOf('app.get("/api/metrics"'));
  assert.match(cache, /requireAdmin/);
});

test('session cookies stay httpOnly and PGP registration stays fail-closed', () => {
  assert.match(cookies, /httpOnly: true/);
  assert.match(cookies, /sameSite: "lax"/);
  assert.match(pgp, /app\.post\("\/api\/auth\/pgp\/register"/);
  assert.match(pgp, /503/);
  assert.match(pgp, /isPgpRegistrationEnabled/);
  const flag = readFileSync(new URL('../server/_core/pgp-flag.ts', import.meta.url), 'utf8');
  assert.match(flag, /ENABLE_PGP_REGISTRATION/);
});

test('high-visibility investor and ICO marketing copy is gated', () => {
  const home = readFileSync(new URL('../client/src/pages/Home.tsx', import.meta.url), 'utf8');
  const about = readFileSync(new URL('../client/src/pages/About.tsx', import.meta.url), 'utf8');
  const agents = readFileSync(new URL('../client/src/pages/AIMarketAgents.tsx', import.meta.url), 'utf8');
  const inbox = readFileSync(new URL('../client/src/pages/DMInbox.tsx', import.meta.url), 'utf8');
  const metrics = readFileSync(new URL('../client/src/pages/InvestorMetrics.tsx', import.meta.url), 'utf8');
  const room = readFileSync(new URL('../client/src/pages/InvestorRoom.tsx', import.meta.url), 'utf8');
  const knowledge = readFileSync(new URL('../client/src/pages/KnowledgeBase.tsx', import.meta.url), 'utf8');
  const platform = readFileSync(new URL('../client/src/pages/PlatformMap.tsx', import.meta.url), 'utf8');
  const command = readFileSync(new URL('../client/src/shells/os/TopCommandBar.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(home, /Investor Access/);
  assert.doesNotMatch(about, /ICO launch/);
  assert.match(agents, /No sale is open/);
  assert.doesNotMatch(agents, /Invest Now/);
  assert.match(inbox, /Mock direct messages are disabled/);
  assert.doesNotMatch(inbox, /ICO launchpad/);
  assert.match(metrics, /Fabricated growth, valuation, and token figures are disabled/);
  assert.doesNotMatch(metrics, /\$125M/);
  assert.match(room, /Live investor metrics are disabled/);
  assert.doesNotMatch(room, /Interested in investing/);
  assert.match(knowledge, /No ICO, presale, whitelist, or public token offering is open/);
  assert.doesNotMatch(knowledge, /April 24, 2027/);
  assert.doesNotMatch(platform, /Full ICO hub/);
  assert.doesNotMatch(command, /buy SKY444/);
  assert.doesNotMatch(command, /Investors \/ ICO/);
});

test('remaining mock pages disclose that they are simulated previews', () => {
  const pages = [
    'APIKeys.tsx',
    'AmbientFeed.tsx',
    'CreatorProfile.tsx',
    'DatingHome.tsx',
    'ProfileWallet.tsx',
    'BountySystem.tsx',
    'StreamGifting.tsx',
    'WebhookManager.tsx',
    'UnifiedMessaging.tsx',
  ];
  for (const page of pages) {
    const source = readFileSync(new URL(`../client/src/pages/${page}`, import.meta.url), 'utf8');
    assert.match(source, /SimulatedPreviewBanner|HonestPreviewPage/, page);
  }
  const wallet = readFileSync(new URL('../client/src/pages/ProfileWallet.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(wallet, /MOCK_ACTIVITY/);
  assert.doesNotMatch(wallet, /\+142 SKY/);
});

test('production HTML has a real web app manifest', () => {
  const html = readFileSync(new URL('../client/index.html', import.meta.url), 'utf8');
  const manifest = JSON.parse(readFileSync(new URL('../client/public/manifest.json', import.meta.url), 'utf8'));
  assert.match(html, /rel="manifest"/);
  assert.equal(manifest.name, 'SKYCOIN4444');
  assert.equal(manifest.start_url, '/');
});

test('financial features and PGP registration stay disabled by default', () => {
  const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
  assert.match(example, /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(example, /PGP_REGISTRATION_ENABLED=false/);
});

test('drizzle journal lists every SQL migration file', () => {
  const journal = JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json', import.meta.url), 'utf8'));
  const tags = new Set(journal.entries.map(entry => entry.tag));
  const files = readdirSync(new URL('../drizzle/', import.meta.url)).filter(name => name.endsWith('.sql'));
  for (const file of files) {
    assert.equal(tags.has(file.replace(/\.sql$/, '')), true, file);
  }
});
