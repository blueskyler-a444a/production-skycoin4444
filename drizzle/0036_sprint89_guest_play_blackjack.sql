CREATE TABLE IF NOT EXISTS `guest_play_sessions` (
  `nonce` varchar(64) NOT NULL,
  `handle` varchar(32) NOT NULL,
  `chips` int NOT NULL DEFAULT 200,
  `refill_day` varchar(10) NULL,
  `plays` int NOT NULL DEFAULT 0,
  `wins` int NOT NULL DEFAULT 0,
  `streak` int NOT NULL DEFAULT 0,
  `best_streak` int NOT NULL DEFAULT 0,
  `games_json` text NULL,
  `achievements_json` text NULL,
  `limits_json` text NULL,
  `blackjack_json` longtext NULL,
  `crash_json` text NULL,
  `server_seed` varchar(128) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `client_seed` varchar(64) NOT NULL,
  `seed_nonce` int NOT NULL DEFAULT 0,
  `daily_wagered` int NOT NULL DEFAULT 0,
  `wager_day` varchar(10) NULL,
  `session_started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `claimed_by_user_id` int NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`nonce`),
  KEY `guest_play_sessions_expires_idx` (`expires_at`),
  KEY `guest_play_sessions_claimed_idx` (`claimed_by_user_id`),
  KEY `guest_play_sessions_handle_idx` (`handle`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guest_play_rounds` (
  `id` varchar(64) NOT NULL,
  `nonce` varchar(64) NOT NULL,
  `handle` varchar(32) NOT NULL,
  `game` varchar(32) NOT NULL,
  `wager` int NOT NULL,
  `payout` int NOT NULL DEFAULT 0,
  `won` tinyint(1) NOT NULL DEFAULT 0,
  `outcome` varchar(160) NOT NULL,
  `near_miss` varchar(160) NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `server_seed` varchar(128) NOT NULL,
  `client_seed` varchar(64) NOT NULL,
  `seed_nonce` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `guest_play_rounds_nonce_idx` (`nonce`, `created_at`),
  KEY `guest_play_rounds_game_idx` (`game`, `created_at`),
  KEY `guest_play_rounds_handle_idx` (`handle`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guest_play_ticker` (
  `id` varchar(64) NOT NULL,
  `handle` varchar(32) NOT NULL,
  `game` varchar(32) NOT NULL,
  `headline` varchar(200) NOT NULL,
  `payout` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `guest_play_ticker_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guest_play_jackpot` (
  `id` varchar(16) NOT NULL,
  `meter` int NOT NULL DEFAULT 444,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guest_play_progress_claims` (
  `user_id` int NOT NULL,
  `nonce` varchar(64) NOT NULL,
  `streak` int NOT NULL DEFAULT 0,
  `best_streak` int NOT NULL DEFAULT 0,
  `achievements_json` text NULL,
  `claimed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `guest_play_progress_claims_nonce_idx` (`nonce`)
);
--> statement-breakpoint
INSERT INTO `guest_play_jackpot` (`id`, `meter`)
SELECT 'charity', 444 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `guest_play_jackpot` WHERE `id` = 'charity');
