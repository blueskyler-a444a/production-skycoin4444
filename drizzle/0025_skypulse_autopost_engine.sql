CREATE TABLE IF NOT EXISTS `skypulse_settings` (
  `setting_key` varchar(64) NOT NULL,
  `setting_value` text NOT NULL,
  `updated_by` int NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `skypulse_audit_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `persona_id` varchar(48) NOT NULL,
  `surface` varchar(24) NOT NULL,
  `topic_key` varchar(160) NOT NULL,
  `subject` varchar(160) NULL,
  `content` text NOT NULL,
  `source` varchar(16) NOT NULL,
  `board_slug` varchar(32) NULL,
  `thread_id` int NULL,
  `post_id` int NULL,
  `social_post_id` int NULL,
  `actor_user_id` int NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `skypulse_audit_created_idx` (`created_at`),
  KEY `skypulse_audit_topic_idx` (`topic_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `skypulse_topic_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `topic_key` varchar(160) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `skypulse_topic_created_idx` (`created_at`),
  KEY `skypulse_topic_key_idx` (`topic_key`)
);
--> statement-breakpoint
INSERT INTO `skypulse_settings` (`setting_key`, `setting_value`)
VALUES
  ('cadence', 'normal'),
  ('boardsThreads', 'true'),
  ('boardsReplies', 'true'),
  ('socialPosts', 'true'),
  ('personasEnabled', '{"late-night-dev":true,"bargain-hunter":true,"arcade-regular":true,"school-learner":true,"noir-poster":true,"language-traveler":true,"charity-regular":true}')
ON DUPLICATE KEY UPDATE `setting_key` = `setting_key`;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'is_pulse_host'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `posts` ADD COLUMN `is_pulse_host` boolean NOT NULL DEFAULT false', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'author_badge'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `posts` ADD COLUMN `author_badge` varchar(32) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'imageboard_posts' AND COLUMN_NAME = 'is_pulse_host'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `imageboard_posts` ADD COLUMN `is_pulse_host` boolean NOT NULL DEFAULT false', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'imageboard_posts' AND COLUMN_NAME = 'author_badge'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `imageboard_posts` ADD COLUMN `author_badge` varchar(32) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
