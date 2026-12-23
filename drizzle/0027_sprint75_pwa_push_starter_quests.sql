CREATE TABLE IF NOT EXISTS `guest_sandbox_sessions` (
  `nonce` varchar(64) NOT NULL,
  `spins_used` int NOT NULL DEFAULT 0,
  `pending_winnings` int NOT NULL DEFAULT 0,
  `charity_points` int NOT NULL DEFAULT 0,
  `last_spin_json` text NULL,
  `claimed_by_user_id` int NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`nonce`),
  KEY `guest_sandbox_sessions_expires_idx` (`expires_at`),
  KEY `guest_sandbox_sessions_claimed_idx` (`claimed_by_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guest_welcome_claims` (
  `user_id` int NOT NULL,
  `nonce` varchar(64) NULL,
  `amount` int NOT NULL,
  `claimed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `guest_welcome_claims_nonce_idx` (`nonce`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `push_subscriptions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `endpoint` varchar(2048) NOT NULL,
  `p256dh` varchar(256) NOT NULL,
  `auth` varchar(256) NOT NULL,
  `user_agent` varchar(320) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `push_subscriptions_endpoint_uidx` (`endpoint`(191)),
  KEY `push_subscriptions_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `push_notification_prefs` (
  `user_id` int NOT NULL,
  `tips` boolean NOT NULL DEFAULT true,
  `dms` boolean NOT NULL DEFAULT true,
  `calls` boolean NOT NULL DEFAULT true,
  `dating` boolean NOT NULL DEFAULT true,
  `boards` boolean NOT NULL DEFAULT true,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `starter_quest_progress` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `step_id` varchar(32) NOT NULL,
  `completed` boolean NOT NULL DEFAULT false,
  `claimed` boolean NOT NULL DEFAULT false,
  `completed_at` timestamp NULL DEFAULT NULL,
  `claimed_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `starter_quest_progress_user_step_uidx` (`user_id`, `step_id`),
  KEY `starter_quest_progress_user_idx` (`user_id`)
);
