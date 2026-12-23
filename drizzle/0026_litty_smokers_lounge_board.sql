INSERT INTO `imageboards` (`slug`, `path`, `title`, `description`)
VALUES
  ('litty', '/litty/', 'Smokers Lounge / Litty Group', '21+ social hangout for music, late-night thoughts, munchies, glass/accessories, and chill vibes. Strictly no illegal sales, sourcing, or trafficking.')
ON DUPLICATE KEY UPDATE
  `path` = VALUES(`path`),
  `title` = VALUES(`title`),
  `description` = VALUES(`description`);
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'imageboard_threads' AND COLUMN_NAME = 'flair'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `imageboard_threads` ADD COLUMN `flair` varchar(32) NULL', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `litty_lounge_presence` (
  `visitor_key` varchar(64) NOT NULL,
  `active` boolean NOT NULL DEFAULT true,
  `last_seen_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`visitor_key`),
  KEY `litty_lounge_presence_active_idx` (`active`, `last_seen_at`)
);
