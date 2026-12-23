CREATE TABLE IF NOT EXISTS `pgp_decrypt_challenges` (
  `id` varchar(64) NOT NULL,
  `purpose` varchar(16) NOT NULL,
  `user_id` int NULL,
  `username` varchar(32) NULL,
  `fingerprint` varchar(64) NOT NULL,
  `public_key` text NOT NULL,
  `code_hash` varchar(64) NOT NULL,
  `encrypted_message` text NOT NULL,
  `expires_at` timestamp NOT NULL,
  `consumed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pgp_decrypt_fingerprint_idx` (`fingerprint`),
  KEY `pgp_decrypt_expires_idx` (`expires_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `pgp_anti_phishing_phrases` (
  `user_id` int NOT NULL,
  `phrase` varchar(80) NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `pgp_dead_drops` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sender_user_id` int NOT NULL,
  `recipient_user_id` int NOT NULL,
  `recipient_fingerprint` varchar(64) NOT NULL,
  `ciphertext` text NOT NULL,
  `ttl_seconds` int NULL,
  `burn_after_reading` boolean NOT NULL DEFAULT false,
  `read_at` timestamp NULL DEFAULT NULL,
  `burned_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pgp_dead_drops_recipient_idx` (`recipient_user_id`, `created_at`),
  KEY `pgp_dead_drops_sender_idx` (`sender_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `moderation_transparency_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `action` varchar(48) NOT NULL,
  `target_type` varchar(32) NOT NULL,
  `target_id` varchar(64) NOT NULL,
  `reason_code` varchar(48) NOT NULL,
  `reason` varchar(240) NOT NULL,
  `actor_user_id` int NULL,
  `prev_hash` varchar(64) NOT NULL,
  `entry_hash` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `moderation_transparency_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `platform_runtime_settings` (
  `setting_key` varchar(64) NOT NULL,
  `setting_value` text NOT NULL,
  `updated_by` int NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `admin_audit_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `actor_user_id` int NOT NULL,
  `action` varchar(64) NOT NULL,
  `details` json NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `admin_audit_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_account_controls` (
  `user_id` int NOT NULL,
  `suspended_at` timestamp NULL DEFAULT NULL,
  `sessions_revoked_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `imageboard_thread_flags` (
  `thread_id` int NOT NULL,
  `pinned` boolean NOT NULL DEFAULT false,
  `locked` boolean NOT NULL DEFAULT false,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`thread_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `super_shop_moderation` (
  `sku` varchar(64) NOT NULL,
  `vendor_fingerprint` varchar(80) NOT NULL,
  `verified` boolean NOT NULL DEFAULT false,
  `flagged` boolean NOT NULL DEFAULT false,
  `note` varchar(240) NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`sku`),
  KEY `super_shop_moderation_vendor_idx` (`vendor_fingerprint`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sandbox_disputes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NULL,
  `opened_by_user_id` int NULL,
  `sku` varchar(64) NULL,
  `status` varchar(24) NOT NULL DEFAULT 'open',
  `summary` varchar(240) NOT NULL,
  `resolution` varchar(240) NULL,
  `resolved_by` int NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `sandbox_disputes_status_idx` (`status`)
);
--> statement-breakpoint
INSERT INTO `platform_runtime_settings` (`setting_key`, `setting_value`)
VALUES
  ('maintenanceBanner', 'false'),
  ('maintenanceMessage', 'Scheduled maintenance is in progress. Public pages remain readable.'),
  ('boardsReadOnly', 'false'),
  ('faucetPaused', 'false'),
  ('wagerPaused', 'false'),
  ('registrationOpen', 'true'),
  ('dailyRewardCap', '250')
ON DUPLICATE KEY UPDATE `setting_key` = `setting_key`;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'suspended_at'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `users` ADD COLUMN `suspended_at` timestamp NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'sessions_revoked_at'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `users` ADD COLUMN `sessions_revoked_at` timestamp NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'imageboard_threads' AND COLUMN_NAME = 'pinned'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `imageboard_threads` ADD COLUMN `pinned` boolean NOT NULL DEFAULT false', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'imageboard_threads' AND COLUMN_NAME = 'locked'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `imageboard_threads` ADD COLUMN `locked` boolean NOT NULL DEFAULT false', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
