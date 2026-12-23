CREATE TABLE IF NOT EXISTS `dropship_products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sku` varchar(64) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `category` varchar(32) NOT NULL,
  `supplier_cost_cents` int NOT NULL,
  `retail_price_cents` int NOT NULL,
  `supplier_url` varchar(500) NOT NULL,
  `supplier_notes` text NOT NULL,
  `glyph` varchar(16) NOT NULL,
  `accent` varchar(16) NOT NULL,
  `stock` int NOT NULL DEFAULT 0,
  `unbranded` boolean NOT NULL DEFAULT true,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `dropship_products_sku_uidx` (`sku`),
  KEY `dropship_products_category_idx` (`category`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `dropship_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `buyer_handle` varchar(80) NOT NULL,
  `shipping_name` varchar(120) NOT NULL,
  `shipping_line1` varchar(200) NOT NULL,
  `shipping_city` varchar(80) NOT NULL,
  `shipping_region` varchar(80) NOT NULL,
  `shipping_postal` varchar(32) NOT NULL,
  `shipping_country` varchar(80) NOT NULL,
  `items_json` json NOT NULL,
  `payment_method` varchar(24) NOT NULL,
  `payment_status` varchar(32) NOT NULL DEFAULT 'pending_payment',
  `fulfillment_status` varchar(32) NOT NULL DEFAULT 'pending',
  `retail_total_cents` int NOT NULL,
  `supplier_cost_cents` int NOT NULL,
  `profit_margin_cents` int NOT NULL,
  `sky444t_amount` int NOT NULL DEFAULT 0,
  `crypto_token` varchar(16) NULL,
  `crypto_amount` varchar(48) NULL,
  `crypto_tx_hash` varchar(80) NULL,
  `stripe_session_id` varchar(128) NULL,
  `receiving_wallet` varchar(64) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `dropship_orders_user_idx` (`user_id`),
  KEY `dropship_orders_fulfillment_idx` (`fulfillment_status`),
  KEY `dropship_orders_payment_idx` (`payment_status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `token_store_purchases` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `bundle_id` varchar(32) NOT NULL,
  `sky444t_amount` int NOT NULL,
  `price_cents` int NOT NULL,
  `payment_method` varchar(24) NOT NULL,
  `payment_status` varchar(32) NOT NULL DEFAULT 'pending_payment',
  `crypto_token` varchar(16) NULL,
  `crypto_amount` varchar(48) NULL,
  `crypto_tx_hash` varchar(80) NULL,
  `stripe_session_id` varchar(128) NULL,
  `credited` boolean NOT NULL DEFAULT false,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `token_store_purchases_user_idx` (`user_id`),
  KEY `token_store_purchases_status_idx` (`payment_status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_ai_credit_balances` (
  `user_id` int NOT NULL,
  `balance_micro_usd` int NOT NULL DEFAULT 0,
  `starter_granted` boolean NOT NULL DEFAULT false,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_ai_usage_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `input_tokens` int NOT NULL,
  `output_tokens` int NOT NULL,
  `usage_source` varchar(16) NOT NULL,
  `provider_cost_usd` decimal(18,10) NOT NULL,
  `billed_micro_usd` int NOT NULL,
  `margin_multiplier` decimal(6,3) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `hope_ai_usage_events_user_idx` (`user_id`),
  KEY `hope_ai_usage_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_ai_metering_config` (
  `id` int NOT NULL AUTO_INCREMENT,
  `config_key` varchar(64) NOT NULL,
  `margin_multiplier` decimal(6,3) NOT NULL DEFAULT 1.250,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hope_ai_metering_config_key_uidx` (`config_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `utility_sink_spends` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `sink_id` varchar(48) NOT NULL,
  `target_ref` varchar(80) NULL,
  `amount_sky444t` int NOT NULL,
  `utility_cents` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `utility_sink_spends_user_idx` (`user_id`),
  KEY `utility_sink_spends_sink_idx` (`sink_id`)
);
