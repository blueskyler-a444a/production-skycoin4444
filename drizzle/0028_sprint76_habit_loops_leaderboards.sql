CREATE TABLE IF NOT EXISTS `global_activity_ticker` (
  `id` int NOT NULL AUTO_INCREMENT,
  `source_key` varchar(80) NOT NULL,
  `kind` varchar(32) NOT NULL,
  `actor_user_id` int NULL,
  `actor_handle` varchar(80) NOT NULL,
  `headline` varchar(240) NOT NULL,
  `amount` int NOT NULL DEFAULT 0,
  `href` varchar(160) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `global_activity_ticker_source_uidx` (`source_key`),
  KEY `global_activity_ticker_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ticker_congratulations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ticker_id` int NOT NULL,
  `from_user_id` int NOT NULL,
  `tip_id` int NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ticker_congratulations_user_item_uidx` (`from_user_id`, `ticker_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `daily_wheel_spins` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `utc_day` varchar(10) NOT NULL,
  `slice_id` varchar(32) NOT NULL,
  `prize_kind` varchar(24) NOT NULL,
  `prize_amount` int NOT NULL DEFAULT 0,
  `roll` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `daily_wheel_spins_user_day_uidx` (`user_id`, `utc_day`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `daily_wheel_inventory` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `item_kind` varchar(32) NOT NULL,
  `quantity` int NOT NULL DEFAULT 0,
  `coupon_bps` int NOT NULL DEFAULT 0,
  `expires_at` timestamp NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `daily_wheel_inventory_user_kind_uidx` (`user_id`, `item_kind`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `habit_login_streaks` (
  `user_id` int NOT NULL,
  `current_streak` int NOT NULL DEFAULT 0,
  `best_streak` int NOT NULL DEFAULT 0,
  `last_login_day` varchar(10) NULL,
  `freeze_count` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `streak_chest_claims` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `cycle` int NOT NULL,
  `day` int NOT NULL,
  `sky444t` int NOT NULL DEFAULT 0,
  `xp` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `streak_chest_claims_user_cycle_day_uidx` (`user_id`, `cycle`, `day`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `streak_freeze_purchases` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `cost_sky444t` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `streak_freeze_purchases_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_boss_goals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `week_stamp` varchar(10) NOT NULL,
  `cause_id` varchar(32) NOT NULL,
  `cause_label` varchar(80) NOT NULL,
  `target_sky444t` int NOT NULL,
  `contributed_sky444t` int NOT NULL DEFAULT 0,
  `contributor_count` int NOT NULL DEFAULT 0,
  `unlocked` boolean NOT NULL DEFAULT false,
  `unlocked_at` timestamp NULL,
  `admin_note` varchar(240) NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_boss_goals_week_uidx` (`week_stamp`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_boss_contributions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `goal_id` int NOT NULL,
  `user_id` int NOT NULL,
  `amount` int NOT NULL,
  `source` varchar(32) NOT NULL,
  `source_ref` varchar(80) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_boss_contributions_goal_idx` (`goal_id`, `created_at`),
  KEY `charity_boss_contributions_user_idx` (`user_id`, `created_at`),
  UNIQUE KEY `charity_boss_contributions_source_uidx` (`source`, `source_ref`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_perk_windows` (
  `id` int NOT NULL AUTO_INCREMENT,
  `perk_id` varchar(32) NOT NULL,
  `week_stamp` varchar(10) NOT NULL,
  `starts_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ends_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_perk_windows_perk_week_uidx` (`perk_id`, `week_stamp`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `weekly_leaderboard_awards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `week_stamp` varchar(10) NOT NULL,
  `tab_id` varchar(24) NOT NULL,
  `user_id` int NOT NULL,
  `rank` int NOT NULL,
  `score` int NOT NULL,
  `league_id` varchar(16) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `weekly_leaderboard_awards_week_tab_user_uidx` (`week_stamp`, `tab_id`, `user_id`),
  KEY `weekly_leaderboard_awards_week_tab_rank_idx` (`week_stamp`, `tab_id`, `rank`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `profile_frame_badges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `badge_id` varchar(32) NOT NULL,
  `week_stamp` varchar(10) NOT NULL,
  `awarded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `profile_frame_badges_user_badge_week_uidx` (`user_id`, `badge_id`, `week_stamp`),
  KEY `profile_frame_badges_user_idx` (`user_id`)
);
