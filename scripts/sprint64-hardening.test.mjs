import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = process.env.SPRINT64_BASE_URL || process.env.SPRINT63_BASE_URL || process.env.SMOKE_BASE_URL;

test('Sentry wiring stays env-gated and free of hardcoded DSNs', () => {
  assert.match(read('package.json'), /"@sentry\/node": "11\.29\.0"/);
  assert.match(read('package.json'), /"@sentry\/react": "11\.29\.0"/);
  assert.match(read('.env.example'), /SENTRY_DSN=/);
  assert.match(read('.env.example'), /VITE_SENTRY_DSN=/);
  assert.doesNotMatch(read('.env.example'), /https:\/\/[a-z0-9]+@/);
  assert.match(read('server/_core/sentry.ts'), /userInfo: false/);
  assert.match(read('server/_core/sentry.ts'), /httpHeaders: false/);
  assert.match(read('server/_core/sentry.ts'), /scrubSentryEvent/);
  assert.match(read('client/src/lib/sentry.ts'), /userInfo: false/);
  assert.match(read('client/src/lib/sentry.ts'), /cookies: false/);
  assert.match(read('client/src/main.tsx'), /initClientSentry/);
  assert.match(read('client/src/components/ErrorBoundary.tsx'), /captureClientException/);
  assert.match(read('client/index.html'), /skycoin-runtime-sentry-dsn/);
  assert.match(read('server/_core/index.ts'), /initServerSentry/);
  assert.match(read('server/_core/index.ts'), /captureServerException/);
  assert.match(read('server/_core/index.ts'), /\/api\/runtime-config/);
  assert.doesNotMatch(read('server/_core/sentry.ts'), /https:\/\/[a-z0-9]{8,}@/);
});

test('health probes stay monitor-ready and uncached', () => {
  assert.match(read('server/_core/health-probes.ts'), /status: "live"/);
  assert.match(read('server/_core/health-probes.ts'), /status: "ready"/);
  assert.match(read('server/_core/index.ts'), /\/api\/health/);
  assert.match(read('server/_core/index.ts'), /PROBE_CACHE_CONTROL/);
  assert.match(read('GO_LIVE_RUNBOOK.md'), /\/api\/runtime-config/);
  assert.match(read('deploy/monitoring/README.md'), /Cache-Control: no-store/);
});

test('Sprint 64 leftover honesty and admin guards stay in source', () => {
  assert.match(read('server/skyschool-gaming-router.ts'), /seedCourses: adminProcedure/);
  assert.match(read('server/skyschool-gaming-router.ts'), /rewardsUnpublished: true/);
  assert.match(read('server/translation-router.ts'), /clearCache: adminProcedure/);
  assert.match(read('server/translation-router.ts'), /cacheHitRate: "Unpublished"/);
  assert.doesNotMatch(read('server/translation-router.ts'), /92\.3%/);
  assert.match(read('client/src/pages/Stories.tsx'), /label: "Stored"/);
  assert.doesNotMatch(read('client/src/pages/Stories.tsx'), />LIVE</);
  assert.match(read('client/src/pages/VODArchive.tsx'), /Viewer counts unpublished/);
  assert.doesNotMatch(read('client/src/pages/VODArchive.tsx'), />LIVE</);
  assert.match(read('client/src/pages/CreateLiveStream.tsx'), /Create stored record/);
  assert.match(read('client/src/pages/CreateLiveStream.tsx'), /flex-wrap/);
  assert.match(read('client/src/pages/Streaming.tsx'), /No stored stream records yet/);
  assert.doesNotMatch(read('client/src/pages/Streaming.tsx'), /Live now!|Start Streaming|No live streams right now/);
  assert.doesNotMatch(read('client/src/pages/CreateLiveStream.tsx'), /Go Live|0 watching/);
  assert.match(read('client/src/components/WebRTCBroadcaster.tsx'), /Create stored record/);
  assert.doesNotMatch(read('client/src/components/WebRTCBroadcaster.tsx'), /Go Live/);
  assert.match(read('client/src/components/StreamViewer.tsx'), /viewer counts unpublished/);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
  assert.match(read('server/_core/cron-expression.ts'), /cron expression list is too long/);
  assert.match(read('server/routers.ts'), /scheduleRecurring: adminProcedure/);
  assert.match(read('server/simulation-router.ts'), /runCycle: adminProcedure/);
  assert.match(read('server/simulation-router.ts'), /seedIfEmpty: adminProcedure/);
  assert.match(read('server/algorithm-router.ts'), /analyzeFraud: adminProcedure/);
  assert.match(read('server/algorithm-router.ts'), /getRunningTests: adminProcedure/);
  assert.match(read('server/_core/runtime-config.ts'), /productionCspConnectSrc/);
});

test('journaled migrations 0000-0019 remain present', () => {
  const journal = JSON.parse(read('drizzle/meta/_journal.json'));
  assert.equal(journal.entries.length, 56);
  assert.equal(journal.entries[14].tag, '0014_supplier_product_submissions');
  assert.equal(journal.entries[19].tag, '0019_economy_profitability_model');
  assert.equal(journal.entries[20].tag, '0020_engagement_fun_sprint');
  assert.equal(journal.entries[21].tag, '0021_pgp_decrypt_darkweb_admin');
  assert.equal(journal.entries[22].tag, '0022_dropship_token_store_ai_metering');
  assert.equal(journal.entries[23].tag, '0024_universal_tips_dating_calling');
  assert.equal(journal.entries[24].tag, '0025_skypulse_autopost_engine');
  assert.equal(journal.entries[25].tag, '0026_litty_smokers_lounge_board');
  assert.equal(journal.entries[26].tag, '0027_sprint75_pwa_push_starter_quests');
  assert.equal(journal.entries[27].tag, '0028_sprint76_habit_loops_leaderboards');
  assert.equal(journal.entries[28].tag, '0029_sprint77_good_karma_mistake_jar');
  assert.equal(journal.entries[29].tag, '0030_sprint81_arcade_messaging2_skyschool_viral');
  assert.equal(journal.entries[30].tag, '0031_sprint79_hangouts_reels_jukebox_vip');
  assert.equal(journal.entries[31].tag, '0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs');
  assert.equal(journal.entries[32].tag, '0033_sprint82_squads_chests_bounties_impact_map');
  assert.equal(journal.entries[33].tag, '0034_referrals_notifications_zaps');
  assert.equal(journal.entries[34].tag, '0035_sprint83_flash_drops_hope_modes_studio');
  assert.equal(journal.entries[35].tag, '0036_sprint89_guest_play_blackjack');
  assert.equal(journal.entries[36].tag, '0037_sprint90_email_login');
  assert.equal(journal.entries[37].tag, '0038_sprint86_comeback_seasons_digest');
  assert.equal(journal.entries[38].tag, '0049_sprint99_family_easter_eggs');
  assert.equal(journal.entries[39].tag, '0048_sprint98_charity_full_circle');
  assert.equal(journal.entries[40].tag, '0044_sprint94_super_shop_checkout');
  assert.equal(journal.entries[41].tag, '0046_sprint96_community_voting');
  assert.equal(journal.entries[42].tag, '0047_sprint97_trump_doge_hub');
  assert.equal(journal.entries[43].tag, '0052_image_upload_fallback');
  assert.equal(journal.entries[44].tag, '0050_sprint100_living_feed_charity_bot');
  assert.equal(journal.entries[45].tag, '0040_sprint92_casual_play');
  assert.equal(journal.entries[46].tag, '0045_sprint95_messaging_calling');
  assert.equal(journal.entries[47].tag, '0051_sprint101_shop_photos_originals');
  assert.equal(journal.entries[48].tag, '0053_sprint102_trade_room');
  assert.equal(journal.entries[49].tag, '0055_sprint104_foundation');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[53].tag, '0058_sprint95_friends_chat_calls');
  assert.equal(journal.entries[54].tag, '0059_sky_school_2_missing_areas');
  assert.equal(journal.entries[55].tag, '0060_second_pass_schema_catchup');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[53].tag, '0058_sprint95_friends_chat_calls');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[52].tag, '0057_sprint106_token_features');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  assert.equal(journal.entries[51].tag, '0054_sprint103_ecosystem');
  assert.equal(journal.entries[50].tag, '0056_sprint105_hope_onboarding');
  for (const entry of journal.entries) {
    assert.equal(existsSync(new URL(`../drizzle/${entry.tag}.sql`, import.meta.url)), true, entry.tag);
  }
});

test('live probes, runtime config, and rewritten leftover shells', { skip: !base }, async () => {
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

  const health = await fetch(`${base}/api/health`);
  const healthJson = await health.json();
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.equal(healthJson.financialFeaturesEnabled, false);
  assert.equal(healthJson.pgpRegistrationEnabled, false);

  const runtime = await fetch(`${base}/api/runtime-config`);
  const runtimeJson = await runtime.json();
  assert.equal(runtime.status, 200);
  assert.equal(runtime.headers.get('cache-control'), 'no-store');
  assert.equal(typeof runtimeJson.sentryEnabled, 'boolean');
  assert.equal(JSON.stringify(runtimeJson).includes('SENTRY_DSN'), false);

  for (const path of ['/stories', '/vod-archive', '/create/live', '/streaming', '/about', '/system-status']) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200, path);
    const csp = response.headers.get('content-security-policy') || '';
    assert.match(csp, /default-src 'self'/);
  }

  const home = await fetch(`${base}/`);
  const html = await home.text();
  assert.match(html, /skycoin-runtime-sentry-dsn/);
  assert.doesNotMatch(html, /sentry\.io/);

  const portrait = await fetch(`${base}/media/founder-1-glasses.jpg`);
  assert.equal(portrait.status, 200);
});
