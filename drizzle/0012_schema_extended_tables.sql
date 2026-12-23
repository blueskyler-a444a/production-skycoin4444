CREATE TABLE IF NOT EXISTS `xp_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`action` varchar(64) NOT NULL,
	`xp_awarded` int NOT NULL,
	`bonus_multiplier` decimal(4,2) DEFAULT '1.00',
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `xp_events_id` PRIMARY KEY(`id`),
	INDEX `xp_events_user_idx` (`user_id`),
	INDEX `xp_events_action_idx` (`action`),
	INDEX `xp_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_xp_profiles` (
	`user_id` int NOT NULL,
	`total_xp` int NOT NULL DEFAULT 0,
	`level` int NOT NULL DEFAULT 1,
	`tier` varchar(32) NOT NULL DEFAULT 'bronze',
	`current_streak` int NOT NULL DEFAULT 0,
	`longest_streak` int NOT NULL DEFAULT 0,
	`last_activity_date` timestamp,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_xp_profiles_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wagers` (
	`id` varchar(64) NOT NULL,
	`challenger_id` int NOT NULL,
	`challenged_id` int,
	`game_type` varchar(64) NOT NULL,
	`amount` decimal(18,8) NOT NULL,
	`currency` varchar(16) NOT NULL DEFAULT 'SKY',
	`status` varchar(32) NOT NULL DEFAULT 'open',
	`winner_id` int,
	`platform_fee` decimal(18,8),
	`expires_at` timestamp NOT NULL,
	`resolved_at` timestamp,
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `wagers_id` PRIMARY KEY(`id`),
	INDEX `wagers_challenger_idx` (`challenger_id`),
	INDEX `wagers_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `battle_passes` (
	`id` varchar(64) NOT NULL,
	`season_id` varchar(64) NOT NULL,
	`name` varchar(128) NOT NULL,
	`is_premium` boolean NOT NULL DEFAULT false,
	`total_tiers` int NOT NULL DEFAULT 100,
	`price` decimal(18,8) NOT NULL DEFAULT '0',
	`start_date` timestamp NOT NULL,
	`end_date` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `battle_passes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `battle_pass_progress` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`battle_pass_id` varchar(64) NOT NULL,
	`current_tier` int NOT NULL DEFAULT 0,
	`is_premium` boolean NOT NULL DEFAULT false,
	`claimed_tiers` json DEFAULT ('[]'),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `battle_pass_progress_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `bp_progress_user_pass_idx` (`user_id`,`battle_pass_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `daily_challenges` (
	`id` varchar(64) NOT NULL,
	`date` varchar(16) NOT NULL,
	`type` varchar(64) NOT NULL,
	`description` text NOT NULL,
	`target_value` int NOT NULL,
	`xp_reward` int NOT NULL,
	`token_reward` decimal(18,8) DEFAULT '0',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_challenges_id` PRIMARY KEY(`id`),
	INDEX `daily_challenges_date_idx` (`date`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `daily_challenge_completions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`challenge_id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`completed_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_challenge_completions_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `dc_completions_challenge_user_idx` (`challenge_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `leaderboard_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leaderboard_type` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`score` decimal(18,4) NOT NULL,
	`rank` int,
	`period` varchar(32) NOT NULL DEFAULT 'all_time',
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `leaderboard_entries_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `lb_type_user_period_idx` (`leaderboard_type`,`user_id`,`period`),
	INDEX `lb_type_score_idx` (`leaderboard_type`,`score`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `carts` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`items` json DEFAULT ('[]'),
	`affiliate_code` varchar(32),
	`subtotal` decimal(18,2) DEFAULT '0',
	`platform_fee` decimal(18,2) DEFAULT '0',
	`total` decimal(18,2) DEFAULT '0',
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `carts_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `carts_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `escrows` (
	`id` varchar(64) NOT NULL,
	`order_id` varchar(64) NOT NULL,
	`buyer_id` int NOT NULL,
	`seller_id` int NOT NULL,
	`amount` decimal(18,2) NOT NULL,
	`platform_fee` decimal(18,2) NOT NULL,
	`seller_amount` decimal(18,2) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'held',
	`stripe_payment_intent_id` varchar(128),
	`released_at` timestamp,
	`refunded_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `escrows_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `escrows_order_idx` (`order_id`),
	INDEX `escrows_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `disputes` (
	`id` varchar(64) NOT NULL,
	`order_id` varchar(64) NOT NULL,
	`opened_by` int NOT NULL,
	`reason` text NOT NULL,
	`evidence` json DEFAULT ('[]'),
	`status` varchar(32) NOT NULL DEFAULT 'open',
	`resolution` varchar(32),
	`resolved_by` int,
	`resolved_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `disputes_id` PRIMARY KEY(`id`),
	INDEX `disputes_order_idx` (`order_id`),
	INDEX `disputes_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `affiliate_links` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(32) NOT NULL,
	`user_id` int NOT NULL,
	`commission_rate` decimal(5,4) DEFAULT '0.05',
	`clicks` int NOT NULL DEFAULT 0,
	`conversions` int NOT NULL DEFAULT 0,
	`total_earned` decimal(18,2) DEFAULT '0',
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `affiliate_links_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `affiliate_links_code_idx` (`code`),
	INDEX `affiliate_links_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `affiliate_conversions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`affiliate_link_id` int NOT NULL,
	`order_id` varchar(64) NOT NULL,
	`order_amount` decimal(18,2) NOT NULL,
	`commission` decimal(18,2) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'pending',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `affiliate_conversions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wallet_connections` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`address` varchar(64) NOT NULL,
	`chain_id` int NOT NULL,
	`wallet_type` varchar(32) NOT NULL,
	`is_primary` boolean NOT NULL DEFAULT false,
	`is_active` boolean NOT NULL DEFAULT true,
	`last_signed_at` timestamp,
	`connected_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `wallet_connections_id` PRIMARY KEY(`id`),
	INDEX `wallet_connections_user_idx` (`user_id`),
	UNIQUE INDEX `wallet_connections_address_idx` (`address`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `staking_records` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`amount` decimal(36,18) NOT NULL,
	`lock_period_days` int NOT NULL,
	`apy` decimal(6,4) NOT NULL,
	`rewards_accrued` decimal(36,18) DEFAULT '0',
	`status` varchar(32) NOT NULL DEFAULT 'active',
	`staked_at` timestamp NOT NULL DEFAULT (now()),
	`unlocks_at` timestamp NOT NULL,
	`unstaked_at` timestamp,
	`last_reward_calc_at` timestamp DEFAULT (now()),
	CONSTRAINT `staking_records_id` PRIMARY KEY(`id`),
	INDEX `staking_records_user_idx` (`user_id`),
	INDEX `staking_records_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `swap_executions` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`from_token` varchar(16) NOT NULL,
	`to_token` varchar(16) NOT NULL,
	`from_amount` decimal(36,18) NOT NULL,
	`to_amount` decimal(36,18) NOT NULL,
	`executed_rate` decimal(36,18) NOT NULL,
	`price_impact` decimal(6,4) NOT NULL,
	`slippage` decimal(6,4) NOT NULL,
	`fee` decimal(36,18) NOT NULL,
	`tx_hash` varchar(128),
	`status` varchar(32) NOT NULL DEFAULT 'pending',
	`confirmed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `swap_executions_id` PRIMARY KEY(`id`),
	INDEX `swap_executions_user_idx` (`user_id`),
	INDEX `swap_executions_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `vesting_schedules` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`total_amount` decimal(36,18) NOT NULL,
	`vested_amount` decimal(36,18) DEFAULT '0',
	`claimed_amount` decimal(36,18) DEFAULT '0',
	`schedule_type` varchar(32) NOT NULL,
	`cliff_months` int DEFAULT 0,
	`vesting_months` int NOT NULL,
	`start_date` timestamp NOT NULL,
	`end_date` timestamp NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vesting_schedules_id` PRIMARY KEY(`id`),
	INDEX `vesting_schedules_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `governance_proposals` (
	`id` varchar(64) NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text NOT NULL,
	`proposer_id` int NOT NULL,
	`proposal_type` varchar(64) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'active',
	`votes_for` decimal(36,18) DEFAULT '0',
	`votes_against` decimal(36,18) DEFAULT '0',
	`quorum_required` decimal(36,18) NOT NULL,
	`start_time` timestamp NOT NULL,
	`end_time` timestamp NOT NULL,
	`executed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `governance_proposals_id` PRIMARY KEY(`id`),
	INDEX `governance_proposals_status_idx` (`status`),
	INDEX `governance_proposals_end_time_idx` (`end_time`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `governance_votes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`proposal_id` varchar(64) NOT NULL,
	`voter_id` int NOT NULL,
	`vote_type` varchar(8) NOT NULL,
	`voting_power` decimal(36,18) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `governance_votes_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `gov_votes_proposal_voter_idx` (`proposal_id`,`voter_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `referral_links` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referrer_id` int NOT NULL,
	`code` varchar(32) NOT NULL,
	`clicks` int NOT NULL DEFAULT 0,
	`conversions` int NOT NULL DEFAULT 0,
	`total_rewards_earned` decimal(18,8) DEFAULT '0',
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referral_links_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `referral_links_code_idx` (`code`),
	INDEX `referral_links_referrer_idx` (`referrer_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `referral_conversions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referral_link_id` int NOT NULL,
	`referred_user_id` int NOT NULL,
	`tier` int NOT NULL DEFAULT 1,
	`reward_amount` decimal(18,8) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'pending',
	`converted_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referral_conversions_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `referral_conversions_referred_user_idx` (`referred_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `dau_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`date` varchar(16) NOT NULL,
	`session_count` int NOT NULL DEFAULT 1,
	`total_session_minutes` int NOT NULL DEFAULT 0,
	`actions_count` int NOT NULL DEFAULT 0,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dau_events_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `dau_events_user_date_idx` (`user_id`,`date`),
	INDEX `dau_events_date_idx` (`date`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `funnel_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`funnel_id` varchar(64) NOT NULL,
	`user_id` int,
	`session_id` varchar(128),
	`step` varchar(64) NOT NULL,
	`step_index` int NOT NULL,
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `funnel_events_id` PRIMARY KEY(`id`),
	INDEX `funnel_events_funnel_step_idx` (`funnel_id`,`step`),
	INDEX `funnel_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cohorts` (
	`id` varchar(64) NOT NULL,
	`name` varchar(128) NOT NULL,
	`cohort_date` varchar(16) NOT NULL,
	`user_count` int NOT NULL DEFAULT 0,
	`retention_data` json DEFAULT ('{}'),
	`ltv_data` json DEFAULT ('{}'),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cohorts_id` PRIMARY KEY(`id`),
	INDEX `cohorts_date_idx` (`cohort_date`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `subscription_tiers` (
	`id` varchar(32) NOT NULL,
	`name` varchar(64) NOT NULL,
	`monthly_price` decimal(10,2) NOT NULL,
	`annual_price` decimal(10,2) NOT NULL,
	`features` json DEFAULT ('[]'),
	`max_creator_channels` int DEFAULT 0,
	`storage_gb` int DEFAULT 1,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `subscription_tiers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_subscriptions` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`tier_id` varchar(32) NOT NULL,
	`stripe_subscription_id` varchar(128),
	`status` varchar(32) NOT NULL DEFAULT 'active',
	`billing_cycle` varchar(16) NOT NULL DEFAULT 'monthly',
	`current_period_start` timestamp NOT NULL,
	`current_period_end` timestamp NOT NULL,
	`cancel_at_period_end` boolean DEFAULT false,
	`canceled_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_subscriptions_id` PRIMARY KEY(`id`),
	INDEX `user_subscriptions_user_idx` (`user_id`),
	INDEX `user_subscriptions_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `platform_fee_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`transaction_type` varchar(64) NOT NULL,
	`transaction_id` varchar(128) NOT NULL,
	`gross_amount` decimal(18,8) NOT NULL,
	`fee_rate` decimal(6,4) NOT NULL,
	`fee_amount` decimal(18,8) NOT NULL,
	`net_amount` decimal(18,8) NOT NULL,
	`currency` varchar(16) NOT NULL DEFAULT 'USD',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `platform_fee_events_id` PRIMARY KEY(`id`),
	INDEX `platform_fee_events_type_idx` (`transaction_type`),
	INDEX `platform_fee_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ad_impressions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`ad_id` varchar(64) NOT NULL,
	`advertiser_id` int NOT NULL,
	`publisher_id` int,
	`user_id` int,
	`impression_type` varchar(32) NOT NULL DEFAULT 'view',
	`revenue` decimal(10,6) NOT NULL,
	`publisher_share` decimal(10,6) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ad_impressions_id` PRIMARY KEY(`id`),
	INDEX `ad_impressions_ad_idx` (`ad_id`),
	INDEX `ad_impressions_advertiser_idx` (`advertiser_id`),
	INDEX `ad_impressions_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `commission_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`affiliate_link_id` int NOT NULL,
	`order_id` varchar(64) NOT NULL,
	`amount` decimal(18,2) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'pending',
	`approved_at` timestamp,
	`paid_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `commission_records_id` PRIMARY KEY(`id`),
	INDEX `commission_records_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `realtime_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`channel` varchar(128) NOT NULL,
	`event_type` varchar(64) NOT NULL,
	`payload` json NOT NULL,
	`published_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `realtime_events_id` PRIMARY KEY(`id`),
	INDEX `realtime_events_channel_idx` (`channel`),
	INDEX `realtime_events_published_idx` (`published_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `websocket_sessions` (
	`id` varchar(128) NOT NULL,
	`user_id` int NOT NULL,
	`subscriptions` json DEFAULT ('[]'),
	`connected_at` timestamp NOT NULL DEFAULT (now()),
	`last_ping_at` timestamp DEFAULT (now()),
	`disconnected_at` timestamp,
	CONSTRAINT `websocket_sessions_id` PRIMARY KEY(`id`),
	INDEX `ws_sessions_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `behavior_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`event_type` varchar(64) NOT NULL,
	`entity_type` varchar(32),
	`entity_id` varchar(64),
	`session_id` varchar(128),
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `behavior_events_id` PRIMARY KEY(`id`),
	INDEX `behavior_events_user_idx` (`user_id`),
	INDEX `behavior_events_event_type_idx` (`event_type`),
	INDEX `behavior_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `engagement_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entity_type` varchar(32) NOT NULL,
	`entity_id` varchar(64) NOT NULL,
	`date` varchar(16) NOT NULL,
	`views` int NOT NULL DEFAULT 0,
	`unique_views` int NOT NULL DEFAULT 0,
	`likes` int NOT NULL DEFAULT 0,
	`comments` int NOT NULL DEFAULT 0,
	`shares` int NOT NULL DEFAULT 0,
	`watch_time_seconds` int DEFAULT 0,
	`revenue_generated` decimal(18,8) DEFAULT '0',
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `engagement_metrics_id` PRIMARY KEY(`id`),
	UNIQUE INDEX `engagement_metrics_entity_date_idx` (`entity_type`,`entity_id`,`date`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `system_analytics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`metric_name` varchar(128) NOT NULL,
	`metric_value` decimal(36,8) NOT NULL,
	`dimensions` json DEFAULT ('{}'),
	`recorded_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `system_analytics_id` PRIMARY KEY(`id`),
	INDEX `system_analytics_metric_name_idx` (`metric_name`),
	INDEX `system_analytics_recorded_idx` (`recorded_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ai_inference_log` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`model` varchar(64) NOT NULL,
	`purpose` varchar(64) NOT NULL,
	`input_tokens` int NOT NULL,
	`output_tokens` int NOT NULL,
	`latency_ms` int NOT NULL,
	`cost_usd` decimal(10,6) NOT NULL,
	`cache_hit` boolean NOT NULL DEFAULT false,
	`user_id` int,
	`entity_id` varchar(64),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_inference_log_id` PRIMARY KEY(`id`),
	INDEX `ai_inference_log_purpose_idx` (`purpose`),
	INDEX `ai_inference_log_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `moderation_decisions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`content_type` varchar(32) NOT NULL,
	`content_id` varchar(64) NOT NULL,
	`decision` varchar(32) NOT NULL,
	`confidence` decimal(5,4) NOT NULL,
	`categories` json DEFAULT ('{}'),
	`ai_model` varchar(64),
	`reviewed_by` int,
	`appealed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `moderation_decisions_id` PRIMARY KEY(`id`),
	INDEX `moderation_decisions_content_idx` (`content_type`,`content_id`),
	INDEX `moderation_decisions_decision_idx` (`decision`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `recommendation_events` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`recommendation_type` varchar(64) NOT NULL,
	`entity_type` varchar(32) NOT NULL,
	`entity_id` varchar(64) NOT NULL,
	`score` decimal(8,6) NOT NULL,
	`clicked` boolean DEFAULT false,
	`converted` boolean DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `recommendation_events_id` PRIMARY KEY(`id`),
	INDEX `recommendation_events_user_idx` (`user_id`),
	INDEX `recommendation_events_type_idx` (`recommendation_type`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `rate_limit_violations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`identifier` varchar(256) NOT NULL,
	`endpoint` varchar(256) NOT NULL,
	`violation_count` int NOT NULL DEFAULT 1,
	`blocked_until` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rate_limit_violations_id` PRIMARY KEY(`id`),
	INDEX `rate_limit_violations_identifier_idx` (`identifier`),
	INDEX `rate_limit_violations_blocked_idx` (`blocked_until`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `fraud_flags` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`flag_type` varchar(64) NOT NULL,
	`severity` varchar(16) NOT NULL,
	`description` text,
	`metadata` json,
	`resolved` boolean NOT NULL DEFAULT false,
	`resolved_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fraud_flags_id` PRIMARY KEY(`id`),
	INDEX `fraud_flags_user_idx` (`user_id`),
	INDEX `fraud_flags_resolved_idx` (`resolved`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `media_assets` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`original_filename` varchar(256) NOT NULL,
	`mime_type` varchar(64) NOT NULL,
	`size_bytes` bigint NOT NULL,
	`s3_key` varchar(512) NOT NULL,
	`cdn_url` varchar(512),
	`status` varchar(32) NOT NULL DEFAULT 'pending',
	`moderation_status` varchar(32) DEFAULT 'pending',
	`moderation_score` decimal(5,4),
	`thumbnail_url` varchar(512),
	`metadata` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`processed_at` timestamp,
	CONSTRAINT `media_assets_id` PRIMARY KEY(`id`),
	INDEX `media_assets_user_idx` (`user_id`),
	INDEX `media_assets_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `video_transcode_jobs` (
	`id` varchar(64) NOT NULL,
	`media_asset_id` varchar(64) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'queued',
	`progress` int NOT NULL DEFAULT 0,
	`hls_playlist_url` varchar(512),
	`quality_variants` json DEFAULT ('[]'),
	`duration_seconds` int,
	`error_message` text,
	`started_at` timestamp,
	`completed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `video_transcode_jobs_id` PRIMARY KEY(`id`),
	INDEX `video_transcode_jobs_asset_idx` (`media_asset_id`),
	INDEX `video_transcode_jobs_status_idx` (`status`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `shadowId` varchar(20);
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `identityMode` enum('shadow','semi','social','public') NOT NULL DEFAULT 'social';
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `behaviorScore` int NOT NULL DEFAULT 50;
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `toxicityScore` int NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `contributionScore` int NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `reliabilityScore` int NOT NULL DEFAULT 50;
--> statement-breakpoint
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `verifiedReveal` boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE `streams` ADD COLUMN IF NOT EXISTS `streamKey` varchar(64);
--> statement-breakpoint
ALTER TABLE `streams` ADD COLUMN IF NOT EXISTS `hlsUrl` text;
--> statement-breakpoint
ALTER TABLE `streams` ADD COLUMN IF NOT EXISTS `rtmpUrl` text;
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `price` decimal(10,2) NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `originalPrice` decimal(10,2);
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `currency` varchar(10) NOT NULL DEFAULT 'USD';
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `subCategory` varchar(100);
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `images` json;
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `stock` int DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `supplier` varchar(255);
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `supplierRating` decimal(3,2) DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `shippingFrom` varchar(100);
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `shippingDays` int DEFAULT 7;
--> statement-breakpoint
ALTER TABLE `dhgateProducts` ADD COLUMN IF NOT EXISTS `shippingCost` decimal(10,2) DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateReviews` ADD COLUMN IF NOT EXISTS `helpful` int DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateReviews` ADD COLUMN IF NOT EXISTS `verified` boolean DEFAULT true;
--> statement-breakpoint
ALTER TABLE `dhgateReviews` ADD COLUMN IF NOT EXISTS `images` json;
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `unitPrice` decimal(10,2) NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `totalPrice` decimal(10,2) NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `adminFee` decimal(10,2) DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `supplierPayout` decimal(10,2) DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `currency` varchar(10) DEFAULT 'USD';
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `shippingAddress` json;
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `trackingNumber` varchar(255);
--> statement-breakpoint
ALTER TABLE `dhgateOrders` ADD COLUMN IF NOT EXISTS `notes` text;
