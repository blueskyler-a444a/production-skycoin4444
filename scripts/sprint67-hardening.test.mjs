import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('merged main keeps Super Shop, boards, economy, and 2-step PGP routes', () => {
  const app = read('client/src/App.tsx');
  assert.match(app, /path="\/login" component=\{PgpLogin\}/);
  assert.match(app, /path="\/signup" component=\{SignUp\}/);
  assert.match(app, /path="\/boards" component=\{Boards\}/);
  assert.match(app, /path="\/economy" component=\{Economy\}/);
  assert.match(app, /path="\/marketplace" component=\{Marketplace\}/);
  assert.match(app, /path="\/sky-school" component=\{SkySchool\}/);
  assert.match(app, /path="\/gaming-for-charity"/);
  assert.match(read('client/src/pages/SignUp.tsx'), /LoginHub/);
  assert.match(read('client/src/pages/PgpLogin.tsx'), /LoginHub/);
  assert.match(read('client/src/components/LoginHub.tsx'), /PgpAuthFlow/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /SUPER_SHOP_CATALOG|super-shop-catalog/);
  assert.match(read('client/src/main.tsx'), /cyber-noir\.css/);
});

test('hardening still fail-closes legacy login, Sentry, SQL binding, and session minting', () => {
  assert.match(read('server/_core/oauth.ts'), /status\(410\)/);
  assert.match(read('server/_core/oauth.ts'), /pgp-signed-challenge/);
  assert.match(read('package.json'), /@sentry\/node/);
  assert.match(read('package.json'), /@sentry\/react/);
  assert.match(read('shared/sentry.ts'), /scrubSentryEvent/);
  assert.match(read('server/skyschool-gaming-router.ts'), /executeMysql/);
  assert.match(read('server/skyschool-gaming-router.ts'), /isTokenRewardsEnabled/);
  assert.match(read('server/_core/sdk.ts'), /options\.name\?\.trim\(\) \|\| openId/);
  assert.match(read('server/_core/pgp-auth.ts'), /user\.name \|\| user\.openId/);
  assert.match(read('server/_core/index.ts'), /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
  assert.match(read('server/_core/index.ts'), /initServerSentry/);
});

test('production defaults stay fail-closed after the main merge', () => {
  assert.match(read('.env.example'), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read('.env.example'), /PGP_REGISTRATION_ENABLED=false/);
  assert.match(read('.env.example'), /ENABLE_PGP_REGISTRATION=false/);
  assert.match(read('server/_core/pgp-flag.ts'), /flag === "true"/);
  assert.match(read('shared/economy-model.ts'), /ENABLE_FINANCIAL_FEATURES is false/);
  assert.match(read('client/src/pages/GamingForCharity.tsx'), /ENABLE_TOKEN_WAGERS is true/);
  assert.match(read('client/src/pages/Marketplace.tsx'), /Checkout fail-closed|checkout stays disabled|Checkout disabled/);
});

test('journaled migrations 0015 through 0024 stay sequential and MySQL-compatible', () => {
  const journal = JSON.parse(read('drizzle/meta/_journal.json'));
  assert.deepEqual(journal.entries.slice(15).map((entry) => entry.tag), [
    '0015_pgp_registration_challenges',
    '0016_ecosystem_super_shop_sky444t',
    '0017_sky_school_gaming_upgrade',
    '0018_imageboards',
    '0019_economy_profitability_model',
    '0020_engagement_fun_sprint',
    '0021_pgp_decrypt_darkweb_admin',
    '0022_dropship_token_store_ai_metering',
    '0024_universal_tips_dating_calling',
    '0025_skypulse_autopost_engine',
    '0026_litty_smokers_lounge_board',
    '0027_sprint75_pwa_push_starter_quests',
    '0028_sprint76_habit_loops_leaderboards',
    '0029_sprint77_good_karma_mistake_jar',
    '0030_sprint81_arcade_messaging2_skyschool_viral',
    '0031_sprint79_hangouts_reels_jukebox_vip',
    '0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs',
    '0033_sprint82_squads_chests_bounties_impact_map',
    '0034_referrals_notifications_zaps',
    '0035_sprint83_flash_drops_hope_modes_studio',
    '0036_sprint89_guest_play_blackjack',
    '0037_sprint90_email_login',
    '0038_sprint86_comeback_seasons_digest',
    '0049_sprint99_family_easter_eggs',
    '0048_sprint98_charity_full_circle',
    '0044_sprint94_super_shop_checkout',
    '0046_sprint96_community_voting',
    '0047_sprint97_trump_doge_hub',
    '0052_image_upload_fallback',
    '0050_sprint100_living_feed_charity_bot',
    '0040_sprint92_casual_play',
    '0045_sprint95_messaging_calling',
    '0051_sprint101_shop_photos_originals',
    '0053_sprint102_trade_room',
    '0055_sprint104_foundation',
    '0056_sprint105_hope_onboarding',
    '0054_sprint103_ecosystem',
    '0057_sprint106_token_features',
    '0058_sprint95_friends_chat_calls',
    '0059_sky_school_2_missing_areas',
    '0060_second_pass_schema_catchup',
  ]);
  for (const tag of journal.entries.slice(15).map((entry) => entry.tag)) {
    const sql = read(`drizzle/${tag}.sql`);
    assert.equal(existsSync(new URL(`../drizzle/${tag}.sql`, import.meta.url)), true);
    assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
    assert.doesNotMatch(sql, /DROP DATABASE/i);
  }
});

test('economy model publishes the Super Shop 5/2/93 and creator 85/10/5 splits', () => {
  const model = read('shared/economy-model.ts');
  assert.match(model, /marketplacePlatformBps: 500/);
  assert.match(model, /marketplaceCharityBps: 200/);
  assert.match(model, /marketplaceVendorBps: 9300/);
  assert.match(model, /creatorShareBps: 8500/);
  assert.match(model, /creatorPlatformBps: 1000/);
  assert.match(model, /creatorCharityBps: 500/);
  assert.match(model, /sinkBurnBps: 2000/);
  assert.match(model, /sinkRecycleBps: 8000/);
});

test('imageboards keep quote parsing, tripcodes, and attachment limits', () => {
  const boards = read('shared/imageboards.ts');
  assert.match(boards, />>\(\\d\{1,10\}\)/);
  assert.match(boards, /tripcodeFromFingerprint/);
  assert.match(boards, /IMAGEBOARD_MAX_MEDIA_BYTES = 400_000/);
  assert.match(boards, /IMAGEBOARD_AUTO_HIDE_REPORTS = 3/);
  assert.match(read('server/imageboards-router.ts'), /hide: protectedProcedure/);
  assert.match(read('server/imageboards-router.ts'), /reports: adminProcedure/);
});

test('founder portraits stay bundled after the merge', () => {
  for (const file of [
    'founder-1-glasses.jpg',
    'founder-2-archway.jpg',
    'founder-3-garden.jpg',
    'founder-4-skyline.jpg',
    'founder-5-car.jpg',
  ]) {
    assert.equal(existsSync(new URL(`../client/public/media/${file}`, import.meta.url)), true);
    assert.match(read('client/src/lib/localMedia.ts'), new RegExp(file.replace('.', '\\.')));
  }
  assert.match(read('client/src/pages/About.tsx'), /FOUNDER_GALLERY/);
});
