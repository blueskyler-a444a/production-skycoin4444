CREATE TABLE IF NOT EXISTS `growth_referral_profiles` (
  `user_id` int NOT NULL,
  `short_fingerprint` varchar(16) NOT NULL,
  `fingerprint` varchar(64) NOT NULL,
  `handle` varchar(50) NULL,
  `referred_by_user_id` int NULL,
  `qualifying_action` varchar(32) NULL,
  `bonus_paid_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `growth_referral_profiles_short_uidx` (`short_fingerprint`),
  KEY `growth_referral_profiles_referrer_idx` (`referred_by_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_referral_payouts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `kind` varchar(32) NOT NULL,
  `amount` int NOT NULL,
  `source` varchar(32) NOT NULL,
  `ref` varchar(80) NOT NULL,
  `idempotency_key` varchar(96) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `growth_referral_payouts_idem_uidx` (`idempotency_key`),
  KEY `growth_referral_payouts_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_community_pool` (
  `id` int NOT NULL,
  `remaining` int NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
INSERT INTO `growth_community_pool` (`id`, `remaining`)
SELECT 1, 250000 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `growth_community_pool` WHERE `id` = 1);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `kind` varchar(32) NOT NULL,
  `title` varchar(120) NOT NULL,
  `body` varchar(280) NOT NULL,
  `href` varchar(160) NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `growth_notifications_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_pulse_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `kind` varchar(32) NOT NULL,
  `handle` varchar(50) NOT NULL,
  `message` varchar(240) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `growth_pulse_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_zaps` (
  `id` int NOT NULL AUTO_INCREMENT,
  `from_user_id` int NOT NULL,
  `to_user_id` int NULL,
  `target_type` varchar(16) NOT NULL,
  `target_id` varchar(64) NOT NULL,
  `amount` int NOT NULL,
  `creator_share` int NOT NULL,
  `charity_share` int NOT NULL,
  `platform_share` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `growth_zaps_target_idx` (`target_type`, `target_id`),
  KEY `growth_zaps_to_idx` (`to_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_pro_memberships` (
  `user_id` int NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `paid_with` varchar(24) NOT NULL,
  `handle_flair` varchar(32) NOT NULL DEFAULT 'PRO',
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_hope_ai_credits` (
  `user_id` int NOT NULL,
  `credits` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `growth_charity_champions` (
  `user_id` int NOT NULL,
  `handle` varchar(50) NOT NULL,
  `points` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `growth_charity_champions_points_idx` (`points`)
);
