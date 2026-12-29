CREATE TABLE IF NOT EXISTS `skypulse_persona_memory` (
  `id` int AUTO_INCREMENT NOT NULL,
  `persona_id` varchar(48) NOT NULL,
  `topic_key` varchar(160) NOT NULL,
  `content` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `skypulse_persona_memory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `skypulse_persona_memory_persona_idx` ON `skypulse_persona_memory` (`persona_id`, `created_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `skypulse_delayed_jobs` (
  `id` int AUTO_INCREMENT NOT NULL,
  `kind` varchar(32) NOT NULL,
  `persona_id` varchar(48) NOT NULL,
  `target_user_id` int,
  `target_post_id` int,
  `payload_json` text NOT NULL,
  `run_at` timestamp NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'queued',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `skypulse_delayed_jobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `skypulse_delayed_jobs_run_idx` ON `skypulse_delayed_jobs` (`status`, `run_at`);
--> statement-breakpoint
CREATE INDEX `skypulse_delayed_jobs_user_idx` ON `skypulse_delayed_jobs` (`target_user_id`, `created_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_bot_hands` (
  `id` int AUTO_INCREMENT NOT NULL,
  `status` varchar(16) NOT NULL,
  `phase` varchar(16) NOT NULL,
  `table_json` text NOT NULL,
  `commentary` text NOT NULL,
  `outcome` varchar(16),
  `social_post_id` int,
  `chips` int NOT NULL,
  `wager` int NOT NULL,
  `points_awarded` int NOT NULL DEFAULT 0,
  `cheer_count` int NOT NULL DEFAULT 0,
  `vote_hit` int NOT NULL DEFAULT 0,
  `vote_stand` int NOT NULL DEFAULT 0,
  `vote_ends_at` timestamp NULL,
  `server_seed` varchar(128) NOT NULL,
  `server_seed_hash` varchar(128) NOT NULL,
  `client_seed` varchar(128) NOT NULL,
  `nonce` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `settled_at` timestamp NULL,
  CONSTRAINT `charity_bot_hands_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `charity_bot_hands_created_idx` ON `charity_bot_hands` (`created_at`);
--> statement-breakpoint
CREATE INDEX `charity_bot_hands_status_idx` ON `charity_bot_hands` (`status`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_bot_votes` (
  `id` int AUTO_INCREMENT NOT NULL,
  `hand_id` int NOT NULL,
  `user_id` int NOT NULL,
  `action` varchar(8) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `charity_bot_votes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `charity_bot_votes_hand_user_uq` ON `charity_bot_votes` (`hand_id`, `user_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_bot_credits` (
  `id` int AUTO_INCREMENT NOT NULL,
  `hand_id` int,
  `user_id` int,
  `kind` varchar(16) NOT NULL,
  `points` int NOT NULL,
  `batch_id` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `charity_bot_credits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `charity_bot_credits_batch_uq` ON `charity_bot_credits` (`batch_id`);
--> statement-breakpoint
CREATE INDEX `charity_bot_credits_created_idx` ON `charity_bot_credits` (`created_at`);
--> statement-breakpoint
CREATE INDEX `charity_bot_credits_user_idx` ON `charity_bot_credits` (`user_id`, `created_at`);
