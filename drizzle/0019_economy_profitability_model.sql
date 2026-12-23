CREATE TABLE IF NOT EXISTS `economy_fee_config` (
  `id` int NOT NULL AUTO_INCREMENT,
  `config_key` varchar(64) NOT NULL,
  `marketplace_platform_bps` int NOT NULL DEFAULT 500,
  `marketplace_charity_bps` int NOT NULL DEFAULT 200,
  `marketplace_vendor_bps` int NOT NULL DEFAULT 9300,
  `creator_share_bps` int NOT NULL DEFAULT 8500,
  `creator_platform_bps` int NOT NULL DEFAULT 1000,
  `creator_charity_bps` int NOT NULL DEFAULT 500,
  `wager_platform_bps` int NOT NULL DEFAULT 100,
  `wager_charity_bps` int NOT NULL DEFAULT 100,
  `school_pro_monthly_cents` int NOT NULL DEFAULT 1200,
  `school_certification_cents` int NOT NULL DEFAULT 4900,
  `sink_burn_bps` int NOT NULL DEFAULT 2000,
  `sink_recycle_bps` int NOT NULL DEFAULT 8000,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `economy_fee_config_key_uidx` (`config_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_revenue_ledger` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `stream` varchar(32) NOT NULL,
  `event_type` varchar(48) NOT NULL,
  `gross_amount` int NOT NULL,
  `platform_amount` int NOT NULL DEFAULT 0,
  `charity_amount` int NOT NULL DEFAULT 0,
  `counterparty_amount` int NOT NULL DEFAULT 0,
  `unit` varchar(16) NOT NULL DEFAULT 'SKY444T',
  `ref` varchar(80) NULL,
  `sandbox` boolean NOT NULL DEFAULT true,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `economy_revenue_ledger_stream_idx` (`stream`),
  KEY `economy_revenue_ledger_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_vendor_profiles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `vendor_name` varchar(120) NOT NULL,
  `vendor_fingerprint` varchar(80) NOT NULL,
  `badge_tier` varchar(24) NOT NULL DEFAULT 'verified',
  `trust_score` int NOT NULL DEFAULT 0,
  `escrow_rating` decimal(3,1) NOT NULL DEFAULT 0.0,
  `pgp_verified` boolean NOT NULL DEFAULT true,
  `featured_slot_id` varchar(32) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `economy_vendor_profiles_fingerprint_uidx` (`vendor_fingerprint`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_featured_slots` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slot_id` varchar(32) NOT NULL,
  `label` varchar(80) NOT NULL,
  `vendor_fingerprint` varchar(80) NULL,
  `monthly_sky444t` int NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'available',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `economy_featured_slots_slot_uidx` (`slot_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_creator_earnings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `creator_id` int NOT NULL,
  `payer_id` int NULL,
  `offer_id` varchar(32) NOT NULL,
  `gross_amount` int NOT NULL,
  `creator_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `sandbox` boolean NOT NULL DEFAULT true,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `economy_creator_earnings_creator_idx` (`creator_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_school_enrollments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `tier_id` varchar(32) NOT NULL,
  `price_cents` int NOT NULL,
  `price_sky444t` int NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'sandbox_recorded',
  `checkout_mode` varchar(24) NOT NULL DEFAULT 'sandbox',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `economy_school_enrollments_user_tier_uidx` (`user_id`, `tier_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_token_sink_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `sink_id` varchar(32) NOT NULL,
  `amount` int NOT NULL,
  `burned` int NOT NULL DEFAULT 0,
  `recycled` int NOT NULL DEFAULT 0,
  `ref` varchar(80) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `economy_token_sink_events_user_idx` (`user_id`),
  KEY `economy_token_sink_events_sink_idx` (`sink_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_treasury_recycle` (
  `id` int NOT NULL AUTO_INCREMENT,
  `source` varchar(32) NOT NULL,
  `source_ref` varchar(80) NULL,
  `recycled` int NOT NULL DEFAULT 0,
  `burned` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `economy_treasury_recycle_source_idx` (`source`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `economy_wager_pool_ledger` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `game` varchar(24) NOT NULL,
  `wager` int NOT NULL,
  `platform_sustainability` int NOT NULL,
  `charity_pool` int NOT NULL,
  `player_reward_pool` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `economy_wager_pool_ledger_user_idx` (`user_id`)
);
