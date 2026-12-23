CREATE TABLE IF NOT EXISTS `sky_school_academy_tracks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(64) NOT NULL,
  `title` varchar(160) NOT NULL,
  `summary` text NOT NULL,
  `accent` varchar(24) NOT NULL,
  `glyph` varchar(16) NOT NULL,
  `course_id` varchar(64) NOT NULL,
  `badge_id` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_academy_tracks_slug_uidx` (`slug`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_academy_lessons` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(80) NOT NULL,
  `track_id` varchar(64) NOT NULL,
  `course_id` varchar(64) NOT NULL,
  `title` varchar(200) NOT NULL,
  `summary` text NOT NULL,
  `minutes` int NOT NULL,
  `order_index` int NOT NULL,
  `body` json NOT NULL,
  `key_points` json NOT NULL,
  `practice` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_academy_lessons_slug_uidx` (`slug`),
  KEY `sky_school_academy_lessons_track_idx` (`track_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_academy_quizzes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(80) NOT NULL,
  `track_id` varchar(64) NOT NULL,
  `course_id` varchar(64) NOT NULL,
  `title` varchar(200) NOT NULL,
  `pass_percent` int NOT NULL,
  `questions` json NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_academy_quizzes_slug_uidx` (`slug`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_lesson_progress` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `lesson_id` varchar(80) NOT NULL,
  `track_id` varchar(64) NOT NULL,
  `completed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_lesson_progress_user_lesson_uidx` (`user_id`, `lesson_id`),
  KEY `sky_school_lesson_progress_user_track_idx` (`user_id`, `track_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_quiz_attempts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `quiz_id` varchar(80) NOT NULL,
  `track_id` varchar(64) NOT NULL,
  `answers` json NOT NULL,
  `percent` int NOT NULL,
  `passed` boolean NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sky_school_quiz_attempts_user_quiz_idx` (`user_id`, `quiz_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_mastery_badges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `badge_id` varchar(64) NOT NULL,
  `track_id` varchar(64) NOT NULL,
  `awarded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_mastery_badges_user_badge_uidx` (`user_id`, `badge_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_reward_claims` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `milestone_id` varchar(80) NOT NULL,
  `reason` varchar(64) NOT NULL,
  `amount` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_reward_claims_user_milestone_uidx` (`user_id`, `milestone_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gaming_player_streaks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `current_streak` int NOT NULL DEFAULT 0,
  `best_streak` int NOT NULL DEFAULT 0,
  `last_play_day` varchar(10) NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gaming_player_streaks_user_uidx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gaming_challenge_completions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `challenge_id` varchar(64) NOT NULL,
  `day_stamp` varchar(10) NOT NULL,
  `progress` int NOT NULL DEFAULT 0,
  `completed` boolean NOT NULL DEFAULT false,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gaming_challenge_completions_user_challenge_day_uidx` (`user_id`, `challenge_id`, `day_stamp`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_wager_commits` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `server_seed` varchar(64) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `consumed` boolean NOT NULL DEFAULT false,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_wager_commits_user_idx` (`user_id`)
);
