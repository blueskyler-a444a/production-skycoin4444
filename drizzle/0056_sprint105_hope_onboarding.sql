CREATE TABLE IF NOT EXISTS `hope_hub_conversations` (
  `id` varchar(32) NOT NULL,
  `actor_key` varchar(80) NOT NULL,
  `title` varchar(160) NOT NULL,
  `created_at` bigint NOT NULL,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `hope_hub_conversations_actor_idx` (`actor_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_hub_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `conversation_id` varchar(32) NOT NULL,
  `role` varchar(16) NOT NULL,
  `content` text NOT NULL,
  `created_at` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `hope_hub_messages_conversation_idx` (`conversation_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_hub_prefs` (
  `actor_key` varchar(80) NOT NULL,
  `history_enabled` boolean NOT NULL DEFAULT true,
  `opted_out` boolean NOT NULL DEFAULT false,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`actor_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_hub_usage_daily` (
  `id` int NOT NULL AUTO_INCREMENT,
  `day_key` varchar(10) NOT NULL,
  `actor_key` varchar(80) NOT NULL,
  `feature` varchar(32) NOT NULL,
  `tokens_in` int NOT NULL DEFAULT 0,
  `tokens_out` int NOT NULL DEFAULT 0,
  `estimated_usd_micros` int NOT NULL DEFAULT 0,
  `request_count` int NOT NULL DEFAULT 0,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hope_hub_usage_day_actor_feature_uidx` (`day_key`, `actor_key`, `feature`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_hub_abuse_blocks` (
  `actor_key` varchar(80) NOT NULL,
  `reason` varchar(240) NOT NULL,
  `until_at` bigint NOT NULL,
  `created_at` bigint NOT NULL,
  PRIMARY KEY (`actor_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_hub_block_list` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pattern` varchar(160) NOT NULL,
  `kind` varchar(32) NOT NULL,
  `created_at` bigint NOT NULL,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `onboarding_progress` (
  `actor_key` varchar(80) NOT NULL,
  `user_id` int NULL,
  `step` varchar(32) NOT NULL,
  `interests` json NOT NULL,
  `completed` boolean NOT NULL DEFAULT false,
  `skipped` boolean NOT NULL DEFAULT false,
  `first_activity_href` varchar(200) NULL,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`actor_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `investor_portal_content` (
  `section` varchar(64) NOT NULL,
  `body` text NOT NULL,
  `updated_by` int NULL,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`section`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `investor_operating_costs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `label` varchar(120) NOT NULL,
  `amount_usd` decimal(12,2) NOT NULL,
  `period` varchar(40) NOT NULL,
  `notes` varchar(400) NULL,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_plus_subscriptions` (
  `user_id` int NOT NULL,
  `status` varchar(32) NOT NULL,
  `stripe_customer_id` varchar(80) NULL,
  `stripe_subscription_id` varchar(80) NULL,
  `current_period_end` bigint NULL,
  `cancel_at_period_end` boolean NOT NULL DEFAULT false,
  `created_at` bigint NOT NULL,
  `updated_at` bigint NOT NULL,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `developer_api_keys` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `name` varchar(80) NOT NULL,
  `key_prefix` varchar(24) NOT NULL,
  `key_hash` varchar(64) NOT NULL,
  `created_at` bigint NOT NULL,
  `last_used_at` bigint NULL,
  `revoked_at` bigint NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `developer_api_keys_hash_uidx` (`key_hash`),
  KEY `developer_api_keys_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `developer_api_usage` (
  `id` int NOT NULL AUTO_INCREMENT,
  `key_id` int NOT NULL,
  `path` varchar(80) NOT NULL,
  `status` int NOT NULL,
  `created_at` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `developer_api_usage_key_idx` (`key_id`)
);
