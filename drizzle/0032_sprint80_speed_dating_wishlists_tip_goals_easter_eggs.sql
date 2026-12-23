CREATE TABLE IF NOT EXISTS `speed_dating_queue` (
  `user_id` int NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'waiting',
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `speed_dating_queue_status_idx` (`status`, `joined_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `speed_dating_rounds` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_low_id` int NOT NULL,
  `user_high_id` int NOT NULL,
  `icebreaker` varchar(240) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'active',
  `extend_count` int NOT NULL DEFAULT 0,
  `thread_id` int NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ends_at` timestamp NOT NULL,
  `ended_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `speed_dating_rounds_low_idx` (`user_low_id`, `status`),
  KEY `speed_dating_rounds_high_idx` (`user_high_id`, `status`),
  KEY `speed_dating_rounds_ends_idx` (`ends_at`, `status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `speed_dating_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `round_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `content` varchar(500) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `speed_dating_messages_round_idx` (`round_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `speed_dating_decisions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `round_id` int NOT NULL,
  `user_id` int NOT NULL,
  `decision` varchar(16) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `speed_dating_decisions_round_user_uidx` (`round_id`, `user_id`),
  KEY `speed_dating_decisions_round_idx` (`round_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `shop_wishlist_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `sku` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `shop_wishlist_items_user_sku_uidx` (`user_id`, `sku`),
  KEY `shop_wishlist_items_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wishlist_shipping_addresses` (
  `user_id` int NOT NULL,
  `shipping_name` varchar(120) NOT NULL,
  `shipping_line1` varchar(200) NOT NULL,
  `shipping_city` varchar(80) NOT NULL,
  `shipping_region` varchar(80) NOT NULL,
  `shipping_postal` varchar(32) NOT NULL,
  `shipping_country` varchar(80) NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wishlist_gift_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `buyer_id` int NOT NULL,
  `recipient_id` int NOT NULL,
  `sku` varchar(64) NOT NULL,
  `title` varchar(200) NOT NULL,
  `amount_sky444t` int NOT NULL,
  `charity_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `payment_method` varchar(24) NOT NULL,
  `payment_status` varchar(32) NOT NULL DEFAULT 'pending_payment',
  `fulfillment_status` varchar(32) NOT NULL DEFAULT 'pending',
  `stripe_session_id` varchar(128) NULL,
  `shipping_name` varchar(120) NOT NULL,
  `shipping_line1` varchar(200) NOT NULL,
  `shipping_city` varchar(80) NOT NULL,
  `shipping_region` varchar(80) NOT NULL,
  `shipping_postal` varchar(32) NOT NULL,
  `shipping_country` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `wishlist_gift_orders_buyer_idx` (`buyer_id`, `created_at`),
  KEY `wishlist_gift_orders_recipient_idx` (`recipient_id`, `created_at`),
  KEY `wishlist_gift_orders_fulfillment_idx` (`fulfillment_status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `live_tip_goals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `creator_id` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `target_amount` int NOT NULL,
  `current_amount` int NOT NULL DEFAULT 0,
  `reward_description` varchar(240) NOT NULL,
  `charity_cause` varchar(120) NULL,
  `status` varchar(24) NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `live_tip_goals_creator_idx` (`creator_id`, `status`),
  KEY `live_tip_goals_status_idx` (`status`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `live_tip_goal_contributions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `goal_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `amount` int NOT NULL,
  `source` varchar(32) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `live_tip_goal_contributions_goal_idx` (`goal_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `easter_egg_config` (
  `egg_key` varchar(24) NOT NULL,
  `enabled` boolean NOT NULL DEFAULT true,
  `title` varchar(160) NOT NULL,
  `dedication` text NOT NULL,
  `kids_names` varchar(240) NULL,
  `custom_notes` text NULL,
  `badge_label` varchar(80) NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`egg_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `easter_egg_unlocks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `egg_key` varchar(24) NOT NULL,
  `badge_label` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `easter_egg_unlocks_user_idx` (`user_id`, `egg_key`)
);
--> statement-breakpoint
INSERT INTO `easter_egg_config` (`egg_key`, `enabled`, `title`, `dedication`, `kids_names`, `custom_notes`, `badge_label`)
VALUES
  ('kids', true, 'Built for My Kids — Always Proud of You', 'This little constellation is for my kids. You are brave, curious, and already legendary. Keep shining, keep asking questions, and know that I am always proud of you.', 'Little Legends', 'Tap a shooting star. Collect the 4444 Family Star badge.', 'Little Legend / 4444 Family Star'),
  ('kaylee', true, 'For Kaylee — Gratitude, Growth & Good Memories', 'This keepsake honors a chapter we shared with gratitude. Thank you for the good memories, the growth, and the kindness. Wishing you peace, joy, and bright days ahead.', '', 'A quiet aurora, a respectful thank-you, and an optional gift of good karma to charity.', 'Good Karma Aurora')
ON DUPLICATE KEY UPDATE `egg_key` = `egg_key`;
