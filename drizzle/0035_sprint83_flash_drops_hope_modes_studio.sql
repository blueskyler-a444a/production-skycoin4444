CREATE TABLE IF NOT EXISTS `flash_drops` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(64) NOT NULL,
  `sku` varchar(64) NOT NULL,
  `title` varchar(160) NOT NULL,
  `blurb` varchar(280) NOT NULL,
  `stock_total` int NOT NULL,
  `stock_remaining` int NOT NULL,
  `price_cents` int NOT NULL,
  `sky444t_price` int NOT NULL,
  `charity_cause_id` varchar(64) NULL,
  `charity_allocation_bps` int NOT NULL DEFAULT 0,
  `starts_at` timestamp NOT NULL,
  `ends_at` timestamp NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'live',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `flash_drops_slug_uidx` (`slug`),
  KEY `flash_drops_status_idx` (`status`, `ends_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `flash_drop_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `drop_id` int NOT NULL,
  `user_id` int NOT NULL,
  `payment_method` varchar(16) NOT NULL,
  `amount_sky444t` int NOT NULL DEFAULT 0,
  `amount_cents` int NOT NULL DEFAULT 0,
  `stripe_session_id` varchar(128) NULL,
  `payment_status` varchar(32) NOT NULL DEFAULT 'paid',
  `fulfillment_status` varchar(32) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `flash_drop_orders_drop_idx` (`drop_id`, `created_at`),
  KEY `flash_drop_orders_user_idx` (`user_id`, `created_at`),
  KEY `flash_drop_orders_fulfillment_idx` (`fulfillment_status`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `group_buys` (
  `id` int NOT NULL AUTO_INCREMENT,
  `invite_code` varchar(24) NOT NULL,
  `sku` varchar(64) NOT NULL,
  `title` varchar(160) NOT NULL,
  `host_user_id` int NULL,
  `status` varchar(16) NOT NULL DEFAULT 'open',
  `expires_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `group_buys_invite_uidx` (`invite_code`),
  KEY `group_buys_sku_idx` (`sku`, `status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `group_buy_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `group_buy_id` int NOT NULL,
  `user_id` int NOT NULL,
  `checked_out` boolean NOT NULL DEFAULT false,
  `paid_sky444t` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `group_buy_members_uidx` (`group_buy_id`, `user_id`),
  KEY `group_buy_members_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `translation_cache` (
  `id` int NOT NULL AUTO_INCREMENT,
  `content_hash` varchar(64) NOT NULL,
  `target_language` varchar(8) NOT NULL,
  `source_language` varchar(16) NOT NULL DEFAULT 'auto',
  `original_text` varchar(5000) NOT NULL,
  `translated_text` varchar(5000) NOT NULL,
  `provider` varchar(24) NOT NULL DEFAULT 'fallback',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `translation_cache_uidx` (`content_hash`, `target_language`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `creator_studio_settings` (
  `user_id` int NOT NULL,
  `tip_goal_sky444t` int NOT NULL DEFAULT 100,
  `vip_club_enabled` boolean NOT NULL DEFAULT false,
  `vip_club_price_sky444t` int NOT NULL DEFAULT 50,
  `impact_card_note` varchar(280) NOT NULL DEFAULT 'Thanks for backing this studio.',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_ai_mode_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `assistant_mode` varchar(32) NOT NULL,
  `billed_usd` decimal(18,10) NOT NULL,
  `charity_usd` decimal(18,10) NOT NULL,
  `charity_sky444t` int NOT NULL DEFAULT 0,
  `fallback` boolean NOT NULL DEFAULT false,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `hope_ai_mode_events_user_idx` (`user_id`, `created_at`),
  KEY `hope_ai_mode_events_mode_idx` (`assistant_mode`, `created_at`)
);
