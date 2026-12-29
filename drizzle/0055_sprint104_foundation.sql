SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'readAt'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `notifications` ADD COLUMN `readAt` timestamp NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'dedupeKey'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `notifications` ADD COLUMN `dedupeKey` varchar(191) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'href'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `notifications` ADD COLUMN `href` varchar(200) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'kind'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `notifications` ADD COLUMN `kind` varchar(64) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'inAppStatus'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `notifications` ADD COLUMN `inAppStatus` varchar(24) NOT NULL DEFAULT ''delivered''', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'emailStatus'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `notifications` ADD COLUMN `emailStatus` varchar(24) NOT NULL DEFAULT ''skipped''', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
UPDATE `notifications` SET `readAt` = `createdAt` WHERE `isRead` = 1 AND `readAt` IS NULL;
--> statement-breakpoint
UPDATE `notifications` SET `kind` = `type` WHERE `kind` IS NULL;
--> statement-breakpoint
SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notifications' AND INDEX_NAME = 'notifications_user_dedupe_uidx'
);
--> statement-breakpoint
SET @ddl := IF(@idx_exists = 0, 'CREATE UNIQUE INDEX `notifications_user_dedupe_uidx` ON `notifications` (`userId`, `dedupeKey`)', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `notification_preferences` (
  `user_id` int NOT NULL,
  `in_app_enabled` boolean NOT NULL DEFAULT true,
  `email_enabled` boolean NOT NULL DEFAULT false,
  `email_types` json NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `notification_deliveries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `notification_id` int NOT NULL,
  `channel` varchar(16) NOT NULL,
  `status` varchar(24) NOT NULL,
  `detail` varchar(240) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `notification_deliveries_notif_idx` (`notification_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `rate_limit_windows` (
  `bucket_key` varchar(191) NOT NULL,
  `window_start` timestamp NOT NULL,
  `hit_count` int NOT NULL DEFAULT 0,
  PRIMARY KEY (`bucket_key`)
);
--> statement-breakpoint
INSERT INTO `notifications` (`userId`, `type`, `title`, `message`, `isRead`, `readAt`, `createdAt`, `href`, `kind`, `dedupeKey`, `inAppStatus`, `emailStatus`)
SELECT
  g.`user_id`,
  'system',
  g.`title`,
  g.`body`,
  CASE WHEN g.`read_at` IS NULL THEN 0 ELSE 1 END,
  g.`read_at`,
  g.`created_at`,
  g.`href`,
  g.`kind`,
  CONCAT('growth:', g.`id`),
  'delivered',
  'skipped'
FROM `growth_notifications` g
WHERE NOT EXISTS (
  SELECT 1 FROM `notifications` n WHERE n.`dedupeKey` = CONCAT('growth:', g.`id`) AND n.`userId` = g.`user_id`
);
