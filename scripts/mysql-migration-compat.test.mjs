import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const extended = readFileSync(new URL('../drizzle/0012_schema_extended_tables.sql', import.meta.url), 'utf8');
const products = readFileSync(new URL('../drizzle/0014_supplier_product_submissions.sql', import.meta.url), 'utf8');
const journal = JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json', import.meta.url), 'utf8'));

test('0012 uses MySQL-compatible ADD COLUMN syntax', () => {
  assert.doesNotMatch(extended, /ADD COLUMN IF NOT EXISTS/);
  assert.match(extended, /ALTER TABLE `users` ADD COLUMN `shadowId` varchar\(20\)/);
  assert.match(extended, /--> statement-breakpoint/);
});

test('0014 separates statements with drizzle breakpoints', () => {
  const statements = products.split('--> statement-breakpoint').map(part => part.trim()).filter(Boolean);
  assert.equal(statements.length, 3);
  assert.match(statements[0], /ADD COLUMN `supplier_id`/);
  assert.match(statements[1], /CREATE INDEX `dhgateProducts_supplier_id_idx`/);
  assert.match(statements[2], /CREATE INDEX `dhgateProducts_review_status_idx`/);
});

test('PGP registration challenge migration is journaled', () => {
  assert.equal(journal.entries.some(entry => entry.tag === '0015_pgp_registration_challenges'), true);
});

test('imageboard migration is journaled and MySQL-compatible', () => {
  const boards = readFileSync(new URL('../drizzle/0018_imageboards.sql', import.meta.url), 'utf8');
  assert.equal(journal.entries.some(entry => entry.tag === '0018_imageboards'), true);
  assert.match(boards, /CREATE TABLE IF NOT EXISTS `imageboards`/);
  assert.doesNotMatch(boards, /ADD COLUMN IF NOT EXISTS/);
  assert.match(boards, /--> statement-breakpoint/);
});

test('economy profitability migration follows imageboards and is MySQL-compatible', () => {
  const economy = readFileSync(new URL('../drizzle/0019_economy_profitability_model.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0018_imageboards'), true);
  assert.equal(tags.includes('0019_economy_profitability_model'), true);
  assert.ok(tags.indexOf('0018_imageboards') < tags.indexOf('0019_economy_profitability_model'));
  assert.match(economy, /CREATE TABLE IF NOT EXISTS `economy_revenue_ledger`/);
  assert.doesNotMatch(economy, /ADD COLUMN IF NOT EXISTS/);
  assert.match(economy, /--> statement-breakpoint/);
});

test('engagement fun sprint migration follows economy model and is MySQL-compatible', () => {
  const engagement = readFileSync(new URL('../drizzle/0020_engagement_fun_sprint.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0020_engagement_fun_sprint'), true);
  assert.ok(tags.indexOf('0019_economy_profitability_model') < tags.indexOf('0020_engagement_fun_sprint'));
  assert.match(engagement, /CREATE TABLE IF NOT EXISTS `engagement_profiles`/);
  assert.doesNotMatch(engagement, /ADD COLUMN IF NOT EXISTS/);
  assert.match(engagement, /--> statement-breakpoint/);
});

test('decrypt-a-code admin migration is journaled as 0021 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0021_pgp_decrypt_darkweb_admin.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0020_engagement_fun_sprint'), true);
  assert.equal(tags.includes('0021_pgp_decrypt_darkweb_admin'), true);
  assert.ok(tags.indexOf('0020_engagement_fun_sprint') < tags.indexOf('0021_pgp_decrypt_darkweb_admin'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `pgp_decrypt_challenges`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `pgp_dead_drops`/);
  assert.match(sql, /information_schema.COLUMNS/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('dropship token store AI metering migration follows 0021 and is MySQL-compatible', () => {
  const dropship = readFileSync(new URL('../drizzle/0022_dropship_token_store_ai_metering.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0022_dropship_token_store_ai_metering'), true);
  assert.ok(tags.indexOf('0021_pgp_decrypt_darkweb_admin') < tags.indexOf('0022_dropship_token_store_ai_metering'));
  assert.match(dropship, /CREATE TABLE IF NOT EXISTS `dropship_orders`/);
  assert.match(dropship, /CREATE TABLE IF NOT EXISTS `token_store_purchases`/);
  assert.match(dropship, /CREATE TABLE IF NOT EXISTS `hope_ai_usage_events`/);
  assert.doesNotMatch(dropship, /ADD COLUMN IF NOT EXISTS/);
  assert.match(dropship, /--> statement-breakpoint/);
});

test('growth sprint migration is journaled as 0034 after 0032 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0034_referrals_notifications_zaps.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  const growth = journal.entries.find(entry => entry.tag === '0034_referrals_notifications_zaps');
  const sprint80 = journal.entries.find(entry => entry.tag === '0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs');
  const sprint82 = journal.entries.find(entry => entry.tag === '0033_sprint82_squads_chests_bounties_impact_map');
  assert.equal(tags.includes('0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs'), true);
  assert.equal(tags.includes('0034_referrals_notifications_zaps'), true);
  assert.equal(tags.includes('0035_sprint83_flash_drops_hope_modes_studio'), true);
  assert.equal(tags.includes('0036_sprint89_guest_play_blackjack'), true);
  assert.equal(tags.includes('0037_sprint90_email_login'), true);
  assert.equal(tags.includes('0038_sprint86_comeback_seasons_digest'), true);
  assert.equal(tags.includes('0049_sprint99_family_easter_eggs'), true);
  assert.equal(tags.includes('0048_sprint98_charity_full_circle'), true);
  assert.equal(tags.includes('0044_sprint94_super_shop_checkout'), true);
  assert.equal(tags.includes('0046_sprint96_community_voting'), true);
  assert.equal(tags.includes('0047_sprint97_trump_doge_hub'), true);
  assert.equal(tags.includes('0052_image_upload_fallback'), true);
  assert.ok(tags.indexOf('0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs') < tags.indexOf('0033_sprint82_squads_chests_bounties_impact_map'));
  assert.ok(tags.indexOf('0033_sprint82_squads_chests_bounties_impact_map') < tags.indexOf('0034_referrals_notifications_zaps'));
  assert.ok(tags.indexOf('0034_referrals_notifications_zaps') < tags.indexOf('0035_sprint83_flash_drops_hope_modes_studio'));
  assert.ok(sprint82.when > sprint80.when);
  assert.ok(growth.when > sprint82.when);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `growth_referral_profiles`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `growth_notifications`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `growth_zaps`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('universal tips dating calling migration is journaled as 0024 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0024_universal_tips_dating_calling.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0022_dropship_token_store_ai_metering'), true);
  assert.equal(tags.includes('0024_universal_tips_dating_calling'), true);
  assert.ok(tags.indexOf('0022_dropship_token_store_ai_metering') < tags.indexOf('0024_universal_tips_dating_calling'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `universal_tips`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `private_inbox_threads`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `webrtc_call_sessions`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `dating_profiles`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_date_raffles`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('skypulse autopost migration is journaled as 0025 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0025_skypulse_autopost_engine.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0025_skypulse_autopost_engine'), true);
  assert.ok(tags.indexOf('0024_universal_tips_dating_calling') < tags.indexOf('0025_skypulse_autopost_engine'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `skypulse_settings`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `skypulse_audit_log`/);
  assert.match(sql, /is_pulse_host/);
  assert.match(sql, /information_schema.COLUMNS/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('litty smokers lounge migration is journaled as 0026 and stays MySQL-compatible', () => {
  const litty = readFileSync(new URL('../drizzle/0026_litty_smokers_lounge_board.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0026_litty_smokers_lounge_board'), true);
  assert.ok(tags.indexOf('0025_skypulse_autopost_engine') < tags.indexOf('0026_litty_smokers_lounge_board'));
  assert.match(litty, /INSERT INTO `imageboards`/);
  assert.match(litty, /'litty'/);
  assert.match(litty, /CREATE TABLE IF NOT EXISTS `litty_lounge_presence`/);
  assert.match(litty, /information_schema.COLUMNS/);
  assert.doesNotMatch(litty, /ADD COLUMN IF NOT EXISTS/);
  assert.match(litty, /--> statement-breakpoint/);
});

test('sprint 75 pwa push starter quests migration is journaled as 0027 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0027_sprint75_pwa_push_starter_quests.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0026_litty_smokers_lounge_board'), true);
  assert.equal(tags.includes('0027_sprint75_pwa_push_starter_quests'), true);
  assert.ok(tags.indexOf('0026_litty_smokers_lounge_board') < tags.indexOf('0027_sprint75_pwa_push_starter_quests'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `push_subscriptions`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `starter_quest_progress`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `guest_sandbox_sessions`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 76 habit loops migration is journaled as 0028 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0028_sprint76_habit_loops_leaderboards.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0028_sprint76_habit_loops_leaderboards'), true);
  assert.ok(tags.indexOf('0027_sprint75_pwa_push_starter_quests') < tags.indexOf('0028_sprint76_habit_loops_leaderboards'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `global_activity_ticker`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `daily_wheel_spins`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `habit_login_streaks`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_boss_goals`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `weekly_leaderboard_awards`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `profile_frame_badges`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 77 good karma migration is journaled as 0029 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0029_sprint77_good_karma_mistake_jar.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0029_sprint77_good_karma_mistake_jar'), true);
  assert.ok(tags.indexOf('0028_sprint76_habit_loops_leaderboards') < tags.indexOf('0029_sprint77_good_karma_mistake_jar'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `good_karma_profiles`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `mistake_jar_drops`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `good_deed_bounties`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `community_cause_votes`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 81 arcade messaging school viral migration is journaled as 0030 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0030_sprint81_arcade_messaging2_skyschool_viral.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0029_sprint77_good_karma_mistake_jar'), true);
  assert.equal(tags.includes('0030_sprint81_arcade_messaging2_skyschool_viral'), true);
  assert.ok(tags.indexOf('0029_sprint77_good_karma_mistake_jar') < tags.indexOf('0030_sprint81_arcade_messaging2_skyschool_viral'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `msg2_group_rooms`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `arcade_rounds`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `sky_school_lte_certificates`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `viral_share_events`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 79 hangouts reels jukebox vip migration is journaled as 0031 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0031_sprint79_hangouts_reels_jukebox_vip.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0030_sprint81_arcade_messaging2_skyschool_viral'), true);
  assert.equal(tags.includes('0031_sprint79_hangouts_reels_jukebox_vip'), true);
  assert.ok(tags.indexOf('0030_sprint81_arcade_messaging2_skyschool_viral') < tags.indexOf('0031_sprint79_hangouts_reels_jukebox_vip'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `hangout_rooms`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `creator_vip_memberships`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 80 speed dating wishlists tip goals easter eggs migration is journaled as 0032 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0031_sprint79_hangouts_reels_jukebox_vip'), true);
  assert.equal(tags.includes('0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs'), true);
  assert.ok(tags.indexOf('0031_sprint79_hangouts_reels_jukebox_vip') < tags.indexOf('0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `speed_dating_queue`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `wishlist_gift_orders`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `live_tip_goals`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `easter_egg_unlocks`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 82 squads chests bounties impact map migration is journaled as 0033 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0033_sprint82_squads_chests_bounties_impact_map.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0033_sprint82_squads_chests_bounties_impact_map'), true);
  assert.ok(tags.indexOf('0032_sprint80_speed_dating_wishlists_tip_goals_easter_eggs') < tags.indexOf('0033_sprint82_squads_chests_bounties_impact_map'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_squads`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `coop_mystery_chests`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `micro_bounties`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_impact_receipts`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 83 flash drops translation studio migration is journaled as 0035 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0035_sprint83_flash_drops_hope_modes_studio.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0035_sprint83_flash_drops_hope_modes_studio'), true);
  assert.ok(tags.indexOf('0034_referrals_notifications_zaps') < tags.indexOf('0035_sprint83_flash_drops_hope_modes_studio'));
  const sprint83 = journal.entries.find(entry => entry.tag === '0035_sprint83_flash_drops_hope_modes_studio');
  const growth = journal.entries.find(entry => entry.tag === '0034_referrals_notifications_zaps');
  assert.ok(sprint83.when > growth.when);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `flash_drops`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `group_buys`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `group_buy_members`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `translation_cache`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `creator_studio_settings`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `hope_ai_mode_events`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 89 guest play blackjack migration is journaled as 0036 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0036_sprint89_guest_play_blackjack.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0036_sprint89_guest_play_blackjack'), true);
  assert.ok(tags.indexOf('0035_sprint83_flash_drops_hope_modes_studio') < tags.indexOf('0036_sprint89_guest_play_blackjack'));
  const sprint89 = journal.entries.find(entry => entry.tag === '0036_sprint89_guest_play_blackjack');
  const sprint83 = journal.entries.find(entry => entry.tag === '0035_sprint83_flash_drops_hope_modes_studio');
  assert.ok(sprint89.when > sprint83.when);
  assert.ok(sprint89.when > 1798128000000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `guest_play_sessions`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `guest_play_rounds`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `guest_play_ticker`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `guest_play_jackpot`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `guest_play_progress_claims`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 90 email login migration is journaled as 0037 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0037_sprint90_email_login.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0037_sprint90_email_login'), true);
  assert.ok(tags.indexOf('0036_sprint89_guest_play_blackjack') < tags.indexOf('0037_sprint90_email_login'));
  const sprint90 = journal.entries.find(entry => entry.tag === '0037_sprint90_email_login');
  const sprint89 = journal.entries.find(entry => entry.tag === '0036_sprint89_guest_play_blackjack');
  assert.equal(sprint90.when, 1798135200000);
  assert.ok(sprint90.when > sprint89.when);
  assert.match(sql, /password_hash/);
  assert.match(sql, /email_normalized/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `email_auth_tokens`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `email_auth_attempts`/);
  assert.match(sql, /information_schema.COLUMNS/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 86 comeback seasons digest migration is journaled as 0038 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0038_sprint86_comeback_seasons_digest.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0038_sprint86_comeback_seasons_digest'), true);
  assert.equal(tags.includes('0036_sprint86_comeback_seasons_digest'), false);
  assert.equal(tags.includes('0037_sprint90_email_login'), true);
  assert.ok(tags.indexOf('0036_sprint89_guest_play_blackjack') < tags.indexOf('0037_sprint90_email_login'));
  assert.ok(tags.indexOf('0037_sprint90_email_login') < tags.indexOf('0038_sprint86_comeback_seasons_digest'));
  const sprint86 = journal.entries.find(entry => entry.tag === '0038_sprint86_comeback_seasons_digest');
  const sprint90 = journal.entries.find(entry => entry.tag === '0037_sprint90_email_login');
  assert.equal(sprint86.when, 1798138800000);
  assert.ok(sprint86.when > sprint90.when);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `streak_vault_claims`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `player_presence`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `season_trophies`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_xp_ledger`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 99 family easter eggs migration is journaled as 0049 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0049_sprint99_family_easter_eggs.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0049_sprint99_family_easter_eggs'), true);
  assert.ok(tags.indexOf('0038_sprint86_comeback_seasons_digest') < tags.indexOf('0049_sprint99_family_easter_eggs'));
  const sprint99 = journal.entries.find(entry => entry.tag === '0049_sprint99_family_easter_eggs');
  const sprint86 = journal.entries.find(entry => entry.tag === '0038_sprint86_comeback_seasons_digest');
  assert.equal(sprint99.when, 1798178400000);
  assert.ok(sprint99.when > sprint86.when);
  assert.match(sql, /color_primary/);
  assert.match(sql, /easter_egg_config/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 98 charity full circle migration is journaled as 0048 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0048_sprint98_charity_full_circle.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0048_sprint98_charity_full_circle'), true);
  const sprint98 = journal.entries.find(entry => entry.tag === '0048_sprint98_charity_full_circle');
  const previous = journal.entries[journal.entries.indexOf(sprint98) - 1];
  assert.equal(sprint98.when, 1798182000000);
  assert.ok(sprint98.when > previous.when);
  assert.equal(tags.includes('0052_image_upload_fallback'), true);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `impact_point_ledger`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `impact_profiles`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_company_receipts`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 94 super shop checkout migration is journaled as 0044 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0044_sprint94_super_shop_checkout.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0044_sprint94_super_shop_checkout'), true);
  assert.ok(tags.indexOf('0048_sprint98_charity_full_circle') < tags.indexOf('0044_sprint94_super_shop_checkout'));
  const sprint94 = journal.entries.find(entry => entry.tag === '0044_sprint94_super_shop_checkout');
  const sprint98 = journal.entries.find(entry => entry.tag === '0048_sprint98_charity_full_circle');
  assert.equal(sprint94.when, 1798185600000);
  assert.ok(sprint94.when > sprint98.when);
  assert.equal(tags.includes('0052_image_upload_fallback'), true);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `shop_cart_items`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `stripe_webhook_events`/);
  assert.match(sql, /buyer_email/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 96 community voting migration is journaled as 0046 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0046_sprint96_community_voting.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0046_sprint96_community_voting'), true);
  assert.ok(tags.indexOf('0044_sprint94_super_shop_checkout') < tags.indexOf('0046_sprint96_community_voting'));
  const sprint96 = journal.entries.find(entry => entry.tag === '0046_sprint96_community_voting');
  const sprint94 = journal.entries.find(entry => entry.tag === '0044_sprint94_super_shop_checkout');
  assert.equal(sprint96.when, 1798189200000);
  assert.ok(sprint96.when > sprint94.when);
  assert.equal(tags.includes('0052_image_upload_fallback'), true);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `linked_chain_wallets`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `community_vote_polls`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `community_vote_ballots`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 97 trump doge hub migration is journaled as 0047 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0047_sprint97_trump_doge_hub.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0047_sprint97_trump_doge_hub'), true);
  assert.ok(tags.indexOf('0046_sprint96_community_voting') < tags.indexOf('0047_sprint97_trump_doge_hub'));
  const sprint97 = journal.entries.find(entry => entry.tag === '0047_sprint97_trump_doge_hub');
  const sprint96 = journal.entries.find(entry => entry.tag === '0046_sprint96_community_voting');
  assert.equal(sprint97.when, 1798196400000);
  assert.ok(sprint97.when > sprint96.when);
  assert.equal(tags.includes('0052_image_upload_fallback'), true);
  assert.ok(tags.indexOf('0047_sprint97_trump_doge_hub') < tags.indexOf('0052_image_upload_fallback'));
  assert.ok(tags.indexOf('0052_image_upload_fallback') < tags.indexOf('0050_sprint100_living_feed_charity_bot'));
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `meme_coin_payments`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `meme_coin_price_alerts`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `meme_coin_shop_orders`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('image upload fallback migration is journaled as 0052 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0052_image_upload_fallback.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  const entry = journal.entries.find(item => item.tag === '0052_image_upload_fallback');
  assert.equal(tags.includes('0052_image_upload_fallback'), true);
  assert.ok(tags.indexOf('0047_sprint97_trump_doge_hub') < tags.indexOf('0052_image_upload_fallback'));
  assert.ok(tags.indexOf('0052_image_upload_fallback') < tags.indexOf('0050_sprint100_living_feed_charity_bot'));
  assert.equal(entry.when, 1798197300000);
  assert.ok(entry.when > 1798196400000);
  assert.ok(entry.when < 1798198200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `uploaded_objects`/);
  assert.match(sql, /longblob/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
});

test('sprint 100 living feed migration is journaled as 0050 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0050_sprint100_living_feed_charity_bot.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0050_sprint100_living_feed_charity_bot'), true);
  assert.ok(tags.indexOf('0052_image_upload_fallback') < tags.indexOf('0050_sprint100_living_feed_charity_bot'));
  const sprint100 = journal.entries.find(entry => entry.tag === '0050_sprint100_living_feed_charity_bot');
  const upload = journal.entries.find(entry => entry.tag === '0052_image_upload_fallback');
  assert.ok(sprint100.when > upload.when);
  assert.equal(sprint100.when, 1798198200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `charity_bot_hands`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `skypulse_persona_memory`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 92 casual play migration is journaled as 0040 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0040_sprint92_casual_play.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0040_sprint92_casual_play'), true);
  assert.ok(tags.indexOf('0038_sprint86_comeback_seasons_digest') < tags.indexOf('0040_sprint92_casual_play'));
  assert.ok(tags.indexOf('0050_sprint100_living_feed_charity_bot') < tags.indexOf('0040_sprint92_casual_play'));
  const sprint92 = journal.entries.find(entry => entry.tag === '0040_sprint92_casual_play');
  assert.equal(sprint92.when, 1798200000000);
  assert.ok(sprint92.when > 1798198200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `casual_play_runs`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `casual_play_scores`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `casual_play_profiles`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `casual_play_rewards`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 95 messaging calling migration is journaled as 0045 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0045_sprint95_messaging_calling.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0045_sprint95_messaging_calling'), true);
  assert.ok(tags.indexOf('0040_sprint92_casual_play') < tags.indexOf('0045_sprint95_messaging_calling'));
  const sprint95 = journal.entries.find(entry => entry.tag === '0045_sprint95_messaging_calling');
  assert.equal(sprint95.when, 1798203600000);
  assert.ok(sprint95.when > 1798200000000);
  assert.match(sql, /msg95_thread_prefs/);
  assert.match(sql, /information_schema.COLUMNS/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 101 shop photos migration is journaled as 0051 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0051_sprint101_shop_photos_originals.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0051_sprint101_shop_photos_originals'), true);
  assert.ok(tags.indexOf('0045_sprint95_messaging_calling') < tags.indexOf('0051_sprint101_shop_photos_originals'));
  const sprint101 = journal.entries.find(entry => entry.tag === '0051_sprint101_shop_photos_originals');
  assert.equal(sprint101.when, 1798207200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `shop_product_media`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 102 trade room migration is journaled as 0053 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0053_sprint102_trade_room.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0053_sprint102_trade_room'), true);
  assert.ok(tags.indexOf('0051_sprint101_shop_photos_originals') < tags.indexOf('0053_sprint102_trade_room'));
  const sprint102 = journal.entries.find(entry => entry.tag === '0053_sprint102_trade_room');
  assert.equal(sprint102.when, 1798214400000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `trade_room_accounts`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 104 foundation migration is journaled as 0055 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0055_sprint104_foundation.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0055_sprint104_foundation'), true);
  assert.ok(tags.indexOf('0053_sprint102_trade_room') < tags.indexOf('0055_sprint104_foundation'));
  const sprint104 = journal.entries.find(entry => entry.tag === '0055_sprint104_foundation');
  assert.equal(sprint104.when, 1798221600000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `notification_preferences`/);
  assert.match(sql, /information_schema.COLUMNS/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 105 hope onboarding migration is journaled as 0056 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0056_sprint105_hope_onboarding.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0056_sprint105_hope_onboarding'), true);
  assert.ok(tags.indexOf('0055_sprint104_foundation') < tags.indexOf('0056_sprint105_hope_onboarding'));
  const sprint105 = journal.entries.find(entry => entry.tag === '0056_sprint105_hope_onboarding');
  assert.equal(sprint105.when, 1798225200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `hope_hub_conversations`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 103 ecosystem migration is journaled as 0054 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0054_sprint103_ecosystem.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0054_sprint103_ecosystem'), true);
  assert.ok(tags.indexOf('0056_sprint105_hope_onboarding') < tags.indexOf('0054_sprint103_ecosystem'));
  const sprint103 = journal.entries.find(entry => entry.tag === '0054_sprint103_ecosystem');
  assert.ok(sprint103.when > 1798225200000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `email_totp`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 106 token features migration is journaled as 0057 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0057_sprint106_token_features.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0057_sprint106_token_features'), true);
  assert.ok(tags.indexOf('0054_sprint103_ecosystem') < tags.indexOf('0057_sprint106_token_features'));
  const sprint106 = journal.entries.find(entry => entry.tag === '0057_sprint106_token_features');
  assert.equal(sprint106.when, 1798228800000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `sky444t_idempotency`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

test('sprint 95 friends chat calls migration is journaled as 0058 and stays MySQL-compatible', () => {
  const sql = readFileSync(new URL('../drizzle/0058_sprint95_friends_chat_calls.sql', import.meta.url), 'utf8');
  const tags = journal.entries.map(entry => entry.tag);
  assert.equal(tags.includes('0058_sprint95_friends_chat_calls'), true);
  assert.equal(tags.at(-1), '0058_sprint95_friends_chat_calls');
  const followup = journal.entries.find(entry => entry.tag === '0058_sprint95_friends_chat_calls');
  assert.equal(followup.when, 1798240000000);
  assert.equal(followup.when, Math.max(...journal.entries.map(entry => entry.when)));
  assert.ok(followup.when > 1798228800000);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `friend_requests`/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS `friendships`/);
  assert.doesNotMatch(sql, /ADD COLUMN IF NOT EXISTS/);
  assert.match(sql, /--> statement-breakpoint/);
});

