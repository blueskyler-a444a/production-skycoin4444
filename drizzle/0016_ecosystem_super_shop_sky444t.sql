CREATE TABLE IF NOT EXISTS `super_shop_products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sku` varchar(64) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `category` varchar(64) NOT NULL,
  `price_cents` int NOT NULL,
  `currency` varchar(8) NOT NULL DEFAULT 'USD',
  `vendor_name` varchar(120) NOT NULL,
  `vendor_fingerprint` varchar(80) NOT NULL,
  `pgp_verified` boolean NOT NULL DEFAULT true,
  `escrow_rating` decimal(3,1) NOT NULL,
  `trust_score` int NOT NULL,
  `charity_cause_id` varchar(64) NULL,
  `charity_allocation_bps` int NOT NULL DEFAULT 0,
  `glyph` varchar(16) NOT NULL,
  `tags` json NOT NULL,
  `stock` int NOT NULL DEFAULT 0,
  `featured` boolean NOT NULL DEFAULT false,
  `status` varchar(24) NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `super_shop_products_sku_uidx` (`sku`),
  KEY `super_shop_products_category_idx` (`category`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `super_shop_cart_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `sku` varchar(64) NOT NULL,
  `quantity` int NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `super_shop_cart_user_sku_uidx` (`user_id`, `sku`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `super_shop_sandbox_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `items` json NOT NULL,
  `total_sky444t` int NOT NULL,
  `charity_points` int NOT NULL DEFAULT 0,
  `status` varchar(24) NOT NULL DEFAULT 'sandbox_recorded',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `super_shop_sandbox_orders_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_impact_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `source` varchar(32) NOT NULL,
  `source_ref` varchar(80) NULL,
  `cause_id` varchar(64) NOT NULL,
  `points` int NOT NULL,
  `sandbox` boolean NOT NULL DEFAULT true,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_impact_events_cause_idx` (`cause_id`),
  KEY `charity_impact_events_source_idx` (`source`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gaming_impact_scores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `display_name` varchar(80) NULL,
  `game_id` varchar(64) NOT NULL,
  `score` int NOT NULL,
  `points` int NOT NULL,
  `cause_id` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `gaming_impact_scores_game_idx` (`game_id`),
  KEY `gaming_impact_scores_score_idx` (`score`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `language_practice_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `room_id` varchar(64) NOT NULL,
  `pair_id` varchar(16) NOT NULL,
  `role` varchar(16) NOT NULL,
  `content` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `language_practice_messages_room_idx` (`room_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_ledger` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `amount` int NOT NULL,
  `reason` varchar(64) NOT NULL,
  `ref` varchar(80) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sky444t_ledger_user_idx` (`user_id`),
  KEY `sky444t_ledger_reason_idx` (`reason`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_wager_rounds` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `game` varchar(24) NOT NULL,
  `wager` int NOT NULL,
  `charity_boost_bps` int NOT NULL DEFAULT 0,
  `cause_id` varchar(64) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `server_seed` varchar(64) NULL,
  `client_seed` varchar(64) NOT NULL,
  `nonce` int NOT NULL,
  `outcome` varchar(64) NOT NULL,
  `won` boolean NOT NULL,
  `payout` int NOT NULL DEFAULT 0,
  `charity_points` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_wager_rounds_user_idx` (`user_id`)
);
