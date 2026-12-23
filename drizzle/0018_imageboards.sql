CREATE TABLE IF NOT EXISTS `imageboards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(32) NOT NULL,
  `path` varchar(32) NOT NULL,
  `title` varchar(120) NOT NULL,
  `description` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `imageboards_slug_uidx` (`slug`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `imageboard_threads` (
  `id` int NOT NULL AUTO_INCREMENT,
  `board_id` int NOT NULL,
  `op_post_id` int NULL,
  `subject` varchar(160) NOT NULL,
  `reply_count` int NOT NULL DEFAULT 0,
  `image_count` int NOT NULL DEFAULT 0,
  `last_bump_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `hidden` boolean NOT NULL DEFAULT false,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `imageboard_threads_board_bump_idx` (`board_id`, `last_bump_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `imageboard_posts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `board_id` int NOT NULL,
  `thread_id` int NOT NULL,
  `author_user_id` int NULL,
  `display_name` varchar(80) NOT NULL,
  `tripcode` varchar(24) NULL,
  `content` text NOT NULL,
  `media_url` text NULL,
  `media_mime` varchar(64) NULL,
  `sage` boolean NOT NULL DEFAULT false,
  `hidden` boolean NOT NULL DEFAULT false,
  `report_count` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `imageboard_posts_thread_idx` (`thread_id`),
  KEY `imageboard_posts_board_idx` (`board_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `imageboard_reports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `post_id` int NOT NULL,
  `reporter_user_id` int NULL,
  `reason` varchar(64) NOT NULL,
  `details` text NULL,
  `status` enum('pending','reviewed','actioned','dismissed') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `imageboard_reports_post_idx` (`post_id`)
);
--> statement-breakpoint
INSERT INTO `imageboards` (`slug`, `path`, `title`, `description`)
VALUES
  ('dev', '/dev/', 'Full-Stack & DevOps', 'Lawful engineering talk: TypeScript, deploys, observability, and review notes.'),
  ('ai', '/ai/', 'HOPE AI & Agents', 'Assistants, evals, and agent workflows. No jailbreaks, no private data dumps.'),
  ('crypto', '/crypto/', 'PGP & Testnet', 'PGP identity, signed challenges, and $0 Sepolia testnet notes. No live funds.'),
  ('gaming', '/gaming/', 'Charity Arcade', 'Casual games and charity arcade scores. No wagering for real money.'),
  ('charity', '/charity/', 'Impact & Causes', 'Lawful giving ideas, volunteer notes, and campaign transparency.'),
  ('general', '/general/', 'Ecosystem Lounge', 'Open community lounge for learning, creating, and connecting.')
ON DUPLICATE KEY UPDATE
  `path` = VALUES(`path`),
  `title` = VALUES(`title`),
  `description` = VALUES(`description`);
