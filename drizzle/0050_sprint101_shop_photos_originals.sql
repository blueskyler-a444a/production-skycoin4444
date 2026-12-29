CREATE TABLE IF NOT EXISTS `shop_product_media` (
  `sku` varchar(64) NOT NULL,
  `source_listing_url` varchar(500) NOT NULL,
  `attribution` text NOT NULL,
  `images_json` json NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`sku`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `originals_entitlements` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `sku` varchar(64) NOT NULL,
  `stripe_session_id` varchar(128),
  `granted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `originals_entitlements_user_sku_uidx` (`user_id`, `sku`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `originals_drafts` (
  `id` varchar(64) NOT NULL,
  `title` varchar(180) NOT NULL,
  `body` text NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'pending_review',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
