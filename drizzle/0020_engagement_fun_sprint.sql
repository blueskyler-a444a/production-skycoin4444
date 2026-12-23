CREATE TABLE IF NOT EXISTS `engagement_profiles` (
  `user_id` int NOT NULL,
  `xp` int NOT NULL DEFAULT 0,
  `rank_id` varchar(24) NOT NULL DEFAULT 'initiate',
  `current_streak` int NOT NULL DEFAULT 0,
  `best_streak` int NOT NULL DEFAULT 0,
  `last_active_day` varchar(10) NULL,
  `last_signin_day` varchar(10) NULL,
  `win_streak` int NOT NULL DEFAULT 0,
  `best_win_streak` int NOT NULL DEFAULT 0,
  `charity_contributed` int NOT NULL DEFAULT 0,
  `quiz_streak` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `engagement_badges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `badge_id` varchar(64) NOT NULL,
  `awarded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `engagement_badges_user_badge_uidx` (`user_id`, `badge_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `engagement_quest_progress` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `quest_id` varchar(32) NOT NULL,
  `day_stamp` varchar(10) NOT NULL,
  `progress` int NOT NULL DEFAULT 0,
  `completed` boolean NOT NULL DEFAULT false,
  `claimed` boolean NOT NULL DEFAULT false,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `engagement_quest_progress_user_quest_day_uidx` (`user_id`, `quest_id`, `day_stamp`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `engagement_activity_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NULL,
  `kind` varchar(32) NOT NULL,
  `message` varchar(240) NOT NULL,
  `xp` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `engagement_activity_events_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `imageboard_reactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `post_id` int NOT NULL,
  `user_id` int NULL,
  `reaction` varchar(16) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `imageboard_reactions_post_user_reaction_uidx` (`post_id`, `user_id`, `reaction`),
  KEY `imageboard_reactions_post_idx` (`post_id`)
);
