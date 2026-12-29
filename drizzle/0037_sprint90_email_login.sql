SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'password_hash'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `users` ADD COLUMN `password_hash` varchar(255) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'email_normalized'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `users` ADD COLUMN `email_normalized` varchar(320) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'email_verified_at'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `users` ADD COLUMN `email_verified_at` timestamp NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
UPDATE `users` u
INNER JOIN (
  SELECT LOWER(TRIM(`email`)) AS normalized_email
  FROM `users`
  WHERE `email` IS NOT NULL AND TRIM(`email`) <> ''
  GROUP BY LOWER(TRIM(`email`))
  HAVING COUNT(*) = 1
) uniq ON LOWER(TRIM(u.`email`)) = uniq.normalized_email
SET u.`email_normalized` = uniq.normalized_email
WHERE u.`email_normalized` IS NULL;
--> statement-breakpoint
SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND INDEX_NAME = 'users_email_normalized_uidx'
);
--> statement-breakpoint
SET @ddl := IF(@idx_exists = 0, 'CREATE UNIQUE INDEX `users_email_normalized_uidx` ON `users` (`email_normalized`)', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `email_auth_tokens` (
  `id` varchar(64) NOT NULL,
  `user_id` int NULL,
  `email_normalized` varchar(320) NOT NULL,
  `purpose` varchar(16) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `consumed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `email_auth_tokens_email_idx` (`email_normalized`, `purpose`),
  KEY `email_auth_tokens_expires_idx` (`expires_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `email_auth_attempts` (
  `account_key` varchar(320) NOT NULL,
  `fail_count` int NOT NULL DEFAULT 0,
  `window_started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `locked_until` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`account_key`)
);
