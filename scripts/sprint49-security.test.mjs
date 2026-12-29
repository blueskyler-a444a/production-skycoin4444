import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const trpc = readFileSync(new URL('../server/_core/trpc.ts', import.meta.url), 'utf8');
const index = readFileSync(new URL('../server/_core/index.ts', import.meta.url), 'utf8');
const routers = readFileSync(new URL('../server/routers.ts', import.meta.url), 'utf8');
const stripe = readFileSync(new URL('../server/stripe-router.ts', import.meta.url), 'utf8');
const ico = readFileSync(new URL('../server/ico-router.ts', import.meta.url), 'utf8');
const simulation = readFileSync(new URL('../server/simulation-router.ts', import.meta.url), 'utf8');
const pgp = readFileSync(new URL('../server/_core/pgp-auth.ts', import.meta.url), 'utf8');
const main = readFileSync(new URL('../client/src/main.tsx', import.meta.url), 'utf8');
const explore = readFileSync(new URL('../client/src/pages/Explore.tsx', import.meta.url), 'utf8');
const social = readFileSync(new URL('../client/src/pages/Social.tsx', import.meta.url), 'utf8');
const loginConst = readFileSync(new URL('../client/src/const.ts', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const journal = readFileSync(new URL('../drizzle/meta/_journal.json', import.meta.url), 'utf8');
const drizzleConfig = readFileSync(new URL('../drizzle.config.ts', import.meta.url), 'utf8');

test('anonymous tRPC mutations fail closed except logout', () => {
  assert.match(trpc, /requireAuthForMutations/);
  assert.match(trpc, /PUBLIC_MUTATIONS = new Set\(\[/);
  assert.match(trpc, /"auth.logout"/);
  assert.match(trpc, /"boards.createThread"/);
});

test('admin preview routes and private channel reads are authorized', () => {
  assert.match(routers, /wave4Admin: router\(\{\s*getStats: adminProcedure/s);
  assert.match(routers, /channel\.isPrivate/);
  assert.match(routers, /isCommunityMember/);
});

test('financial webhook and token-sale surfaces fail closed', () => {
  assert.match(stripe, /Unsigned Stripe events are not accepted/);
  assert.match(stripe, /Payment webhooks are disabled/);
  assert.match(ico, /saleOpen: false/);
  assert.match(ico, /getLeaderboard: publicProcedure.query\(async \(\) => \{\s*return \[\];/s);
});

test('upload, AI stream, and scheduled sprint endpoints are authenticated or sanitized', () => {
  const upload = readFileSync(new URL('../server/_core/upload-route.ts', import.meta.url), 'utf8');
  assert.match(index, /app\.post\("\/api\/upload"/);
  assert.match(upload, /Authentication required to upload files/);
  assert.match(index, /prompt exceeds 8000 characters/);
  assert.match(index, /Scheduled sprint failed/);
  assert.doesNotMatch(index, /res\.status\(500\)\.json\(\{ error: String\(err\) \}\)/);
});

test('synthetic persona generation stays disabled', () => {
  assert.match(simulation, /AI persona post generation is disabled/);
  assert.match(simulation, /AI persona seeding is disabled/);
  assert.match(index, /simulated_engines.disabled/);
});

test('schema-extended tables are journaled and configured', () => {
  assert.match(journal, /0012_schema_extended_tables/);
  assert.match(drizzleConfig, /schema-extended\.ts/);
  assert.equal(pkg.dependencies.morgan, '^1.12.1');
  assert.equal(pkg.devDependencies.vitest, '^4.1.12');
  assert.equal(pkg.devDependencies.esbuild, '0.28.2');
});

test('flat admin procedures and PGP challenge responses fail closed', () => {
  assert.match(routers, /listUsers: adminProcedure/);
  assert.match(routers, /getAuditLogs: adminProcedure/);
  assert.match(routers, /Market scanning is disabled/);
  assert.match(pgp, /Unable to issue a login challenge/);
  assert.doesNotMatch(pgp, /Active identity not found/);
  assert.match(index, /TRUST_PROXY === "1"/);
});

test('anonymous public pages do not bounce home on unauthorized queries', () => {
  assert.doesNotMatch(main, /window\.location\.href = getLoginUrl\(\)/);
  assert.match(explore, /suggestedFollows\.useQuery\(undefined, \{ enabled: !!user, retry: false \}\)/);
  assert.match(social, /suggestedFollows\.useQuery\(undefined, \{ enabled: !!user, retry: false \}\)/);
  assert.match(loginConst, /LOGIN_PATH = "\/login"/);
  assert.match(loginConst, /getLoginUrl = \(_provider\?: "google" \| "github" \| "email"\) => LOGIN_PATH/);
  assert.doesNotMatch(loginConst, /app-auth|VITE_OAUTH_PORTAL_URL/);
});

test('financial preview APIs and fabricated analytics stay unpublished', () => {
  assert.match(routers, /Payout approval is disabled while financial features are off/);
  assert.match(routers, /Marketplace checkout is disabled while financial features are off/);
  assert.match(routers, /status: "unavailable" as const/);
  const analytics = readFileSync(new URL('../client/src/pages/Analytics.tsx', import.meta.url), 'utf8');
  const about = readFileSync(new URL('../client/src/pages/About.tsx', import.meta.url), 'utf8');
  const search = readFileSync(new URL('../client/src/pages/UniversalSearch.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(analytics, /\$44,400|2,847/);
  assert.doesNotMatch(about, /48,200\+|\$127K\+/);
  assert.doesNotMatch(search, /\$1\.03B treasury|\$50,000 prize pool/);
  const governance = readFileSync(new URL('../client/src/pages/Governance.tsx', import.meta.url), 'utf8');
  const socialCore = readFileSync(new URL('../server/social-core.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(social, /\$0\.0444|\+4\.44%/);
  assert.doesNotMatch(governance, /Genesis Vote #001|100% Participation/);
  assert.doesNotMatch(socialCore, /SKY444 just hit a new ATH|raised \$50K/);
});
