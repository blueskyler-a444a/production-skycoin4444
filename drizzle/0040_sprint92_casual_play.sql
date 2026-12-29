CREATE TABLE IF NOT EXISTS `casual_play_runs` (
  `id` varchar(64) NOT NULL,
  `game_id` varchar(24) NOT NULL,
  `user_id` int NULL,
  `guest_id` varchar(64) NULL,
  `display_name` varchar(80) NOT NULL,
  `seed` int NOT NULL,
  `daily` boolean NOT NULL DEFAULT false,
  `day_stamp` varchar(10) NOT NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `submitted_at` timestamp NULL,
  `score` int NULL,
  `duration_ms` int NULL,
  `combo` int NULL,
  `moves` int NULL,
  PRIMARY KEY (`id`),
  KEY `casual_play_runs_game_day_idx` (`game_id`, `day_stamp`),
  KEY `casual_play_runs_user_idx` (`user_id`, `started_at`),
  KEY `casual_play_runs_guest_idx` (`guest_id`, `started_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `casual_play_scores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `run_id` varchar(64) NOT NULL,
  `game_id` varchar(24) NOT NULL,
  `user_id` int NULL,
  `guest_id` varchar(64) NULL,
  `display_name` varchar(80) NOT NULL,
  `score` int NOT NULL,
  `combo` int NOT NULL DEFAULT 0,
  `daily` boolean NOT NULL DEFAULT false,
  `day_stamp` varchar(10) NOT NULL,
  `week_stamp` varchar(10) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `casual_play_scores_run_uidx` (`run_id`),
  KEY `casual_play_scores_board_idx` (`game_id`, `day_stamp`, `score`),
  KEY `casual_play_scores_week_idx` (`game_id`, `week_stamp`, `score`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `casual_play_profiles` (
  `identity_key` varchar(80) NOT NULL,
  `user_id` int NULL,
  `guest_id` varchar(64) NULL,
  `display_name` varchar(80) NOT NULL,
  `current_streak` int NOT NULL DEFAULT 0,
  `best_streak` int NOT NULL DEFAULT 0,
  `last_play_day` varchar(10) NULL,
  `bests_json` text NOT NULL,
  `achievements_json` text NOT NULL,
  `games_played_json` text NOT NULL,
  `charity_xp` int NOT NULL DEFAULT 0,
  `demo_chips` int NOT NULL DEFAULT 80,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`identity_key`),
  KEY `casual_play_profiles_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `casual_play_rewards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `run_id` varchar(64) NOT NULL,
  `day_stamp` varchar(10) NOT NULL,
  `sky444t` int NOT NULL DEFAULT 0,
  `charity_xp` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `casual_play_rewards_run_uidx` (`run_id`),
  KEY `casual_play_rewards_user_day_idx` (`user_id`, `day_stamp`)
);
