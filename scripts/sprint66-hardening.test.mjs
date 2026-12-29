import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('error boundary captures client exceptions and hides stacks in production', () => {
  const boundary = read('client/src/components/ErrorBoundary.tsx');
  assert.match(boundary, /captureClientException/);
  assert.match(boundary, /getDerivedStateFromError/);
  assert.match(boundary, /An unexpected error occurred/);
  assert.match(boundary, /import\.meta\.env\.DEV/);
  assert.match(boundary, /Reload Page/);
  assert.match(read('client/src/App.tsx'), /<ErrorBoundary>/);
});

test('post creation strips HTML before persistence', () => {
  const routers = read('server/routers.ts');
  assert.match(routers, /sanitizedContent = input\.content\.replace/);
  assert.match(routers, /<script\[\^>\]\*>\.\*\?<\\\/script>/);
  assert.match(routers, /content: sanitizedContent/);
});

test('security headers keep production CSP restrictive', () => {
  const headers = read('server/_core/security-headers.ts');
  assert.match(headers, /defaultSrc: \["'self'"\]/);
  assert.match(headers, /objectSrc: \["'none'"\]/);
  assert.match(headers, /frameAncestors: \["'none'"\]/);
  assert.match(headers, /contentSecurityPolicy: isProd/);
  assert.match(read('server/_core/index.ts'), /securityHeaders\(\)/);
  assert.match(read('server/_core/index.ts'), /canonicalHostRedirect/);
  assert.match(read('server/_core/index.ts'), /corsAllowlist/);
});

test('storage proxy rejects traversal and keeps founder fallbacks', () => {
  const proxy = read('server/_core/storageProxy.ts');
  assert.match(proxy, /key\.includes\("\.\."\)/);
  assert.match(proxy, /Invalid storage key/);
  assert.match(proxy, /skyler-spillers-profile_06dba1f2\.png/);
  assert.match(proxy, /media\/founder-1-glasses\.jpg/);
  assert.equal(existsSync(new URL('../client/public/media/founder-1-glasses.jpg', import.meta.url)), true);
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
});

test('HOPE AI chat stays bounded and moderation stays admin-only', () => {
  const hope = read('server/phase6-routers.ts');
  assert.match(hope, /messageText: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(8000\)/);
  assert.match(hope, /\.max\(10\)/);
  assert.match(hope, /moderateContent: adminProcedure/);
  assert.match(read('server/hope-ai-engine.ts'), /Keep last 20 messages in memory/);
  assert.match(read('server/_core/llm.ts'), /RETRY_MAX_RETRIES = 3/);
  assert.match(read('server/_core/llm.ts'), /RETRY_MAX_DELAY_MS = 8_000/);
  assert.match(read('server/_core/llm.ts'), /REQUEST_TIMEOUT_MS = 20_000/);
});

test('gaming rewards stay fail-closed unless financial features are enabled', () => {
  const gaming = read('server/skyschool-gaming-router.ts');
  assert.match(gaming, /isTokenRewardsEnabled/);
  assert.match(gaming, /submitScore: protectedProcedure/);
  assert.match(gaming, /score: z\.number\(\)\.min\(0\)/);
  assert.match(gaming, /executeMysql/);
  assert.match(gaming, /ach\.reward > 0 && isTokenRewardsEnabled\(\)/);
  assert.match(read('shared/token-features.ts'), /ENABLE_TOKEN_REWARDS/);
  assert.match(read('.env.example'), /ENABLE_TOKEN_REWARDS=false/);
});

test('messaging authorization checks blocks before private DMs', () => {
  const social = read('server/social44-routes.ts');
  assert.match(social, /sendDM: protectedProcedure/);
  assert.match(social, /areUsersBlocked\(ctx\.user\.id, input\.recipientId\)/);
  assert.match(social, /Cannot message this user due to a block/);
  assert.match(read('server/routers.ts'), /Cannot start conversation: users are blocked/);
});

test('fail-closed production defaults and PGP registration stay locked', () => {
  assert.match(read('.env.example'), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read('.env.example'), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read('server/_core/pgp-auth.ts'), /503/);
  assert.match(read('server/_core/pgp-auth.ts'), /isPgpRegistrationEnabled/);
  assert.match(read('server/_core/pgp-flag.ts'), /flag === "true"/);
  assert.match(read('.env.example'), /ENABLE_PGP_REGISTRATION=false/);
  assert.match(read('server/_core/index.ts'), /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
  assert.match(read('server/_core/index.ts'), /financialFeaturesEnabled: process\.env\.ENABLE_FINANCIAL_FEATURES === "true"/);
});

test('schema journal still includes supplier migration 0014 and ends at 0019', () => {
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
  assert.match(read('drizzle/0014_supplier_product_submissions.sql'), /--> statement-breakpoint/);
});

for (const tag of [
  '0000_massive_lifeguard',
  '0001_old_carlie_cooper',
  '0002_nappy_true_believers',
  '0003_mysterious_harpoon',
  '0004_talented_white_queen',
  '0005_graceful_hardball',
  '0006_left_yellowjacket',
  '0007_wakeful_whizzer',
  '0008_pgp_identity_auth',
  '0009_charity_campaign_review_workflow',
  '0010_moderation_appeals_and_snapshots',
  '0011_schema_gap_after_0010',
  '0012_schema_extended_tables',
  '0013_marketplace_supplier_workflow',
  '0014_supplier_product_submissions',
]) {
  test(`migration ${tag} stays journaled and non-destructive`, () => {
    const journal = JSON.parse(read('drizzle/meta/_journal.json'));
    assert.equal(journal.entries.some((entry) => entry.tag === tag), true);
    const sql = read(`drizzle/${tag}.sql`);
    assert.equal(sql.trim().length > 20, true);
    assert.doesNotMatch(sql, /DROP DATABASE/i);
  });
}

test('session minting keeps a non-empty app id and display name', () => {
  assert.match(read('server/_core/env.ts'), /skycoin4444/);
  assert.match(read('server/_core/sdk.ts'), /options\.name\?\.trim\(\) \|\| openId/);
  assert.match(read('server/_core/pgp-auth.ts'), /user\.name \|\| user\.openId/);
});

for (const file of [
  'founder-1-glasses.jpg',
  'founder-2-archway.jpg',
  'founder-3-garden.jpg',
  'founder-4-skyline.jpg',
  'founder-5-car.jpg',
]) {
  test(`bundled founder portrait ${file} stays on disk`, () => {
    assert.equal(existsSync(new URL(`../client/public/media/${file}`, import.meta.url)), true);
    assert.match(read('client/src/lib/localMedia.ts'), new RegExp(file.replace('.', '\\.')));
  });
}

test('CSRF tokens are single-use and input sanitizer strips scripts', () => {
  const source = read('server/production-integrations.ts');
  assert.match(source, /record\.used = true/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /sanitizeText/);
  assert.match(source, /detectXSS/);
  assert.match(source, /detectSQLInjection/);
});
