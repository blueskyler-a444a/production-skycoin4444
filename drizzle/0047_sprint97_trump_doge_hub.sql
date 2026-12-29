CREATE TABLE IF NOT EXISTS `meme_coin_payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `public_id` varchar(32) NOT NULL,
  `user_id` int NOT NULL,
  `purpose` varchar(16) NOT NULL,
  `purpose_ref` varchar(64) NOT NULL,
  `coin` varchar(12) NOT NULL,
  `usd_cents` int NOT NULL,
  `quoted_amount` varchar(32) NOT NULL,
  `quoted_price_usd` varchar(32) NOT NULL,
  `receive_address` varchar(80) NOT NULL,
  `reference_key` varchar(64) NULL,
  `status` varchar(16) NOT NULL DEFAULT 'pending',
  `received_amount` varchar(32) NULL,
  `confirmations` int NOT NULL DEFAULT 0,
  `tx_id` varchar(128) NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `meme_coin_payments_public_uidx` (`public_id`),
  KEY `meme_coin_payments_user_idx` (`user_id`, `created_at`),
  KEY `meme_coin_payments_status_idx` (`status`, `expires_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `meme_coin_price_alerts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `coin` varchar(12) NOT NULL,
  `direction` varchar(8) NOT NULL,
  `target_usd` varchar(32) NOT NULL,
  `active` boolean NOT NULL DEFAULT true,
  `triggered_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `meme_coin_price_alerts_user_idx` (`user_id`, `active`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `meme_coin_shop_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `payment_public_id` varchar(32) NOT NULL,
  `cart_json` text NOT NULL,
  `usd_cents` int NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'pending_payment',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `meme_coin_shop_orders_payment_uidx` (`payment_public_id`),
  KEY `meme_coin_shop_orders_user_idx` (`user_id`, `created_at`)
);
