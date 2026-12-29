CREATE TABLE IF NOT EXISTS `impact_point_ledger` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `source` varchar(32) NOT NULL,
  `source_ref` varchar(96) NOT NULL,
  `base_points` int NOT NULL DEFAULT 0,
  `awarded_points` int NOT NULL DEFAULT 0,
  `match_hour` boolean NOT NULL DEFAULT false,
  `wheel_multiplier_bps` int NOT NULL DEFAULT 10000,
  `utc_day` varchar(10) NOT NULL,
  `utc_month` varchar(7) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `impact_point_ledger_source_uidx` (`source`, `source_ref`),
  KEY `impact_point_ledger_user_day_idx` (`user_id`, `utc_day`),
  KEY `impact_point_ledger_month_idx` (`utc_month`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `impact_profiles` (
  `user_id` int NOT NULL,
  `lifetime_points` int NOT NULL DEFAULT 0,
  `month_points` int NOT NULL DEFAULT 0,
  `utc_month` varchar(7) NOT NULL,
  `streak` int NOT NULL DEFAULT 0,
  `last_give_day` varchar(10) NULL,
  `freeze_available` boolean NOT NULL DEFAULT false,
  `freeze_used_week` varchar(10) NULL,
  `wheel_day` varchar(10) NULL,
  `wheel_multiplier_bps` int NOT NULL DEFAULT 10000,
  `handle` varchar(64) NULL,
  `team_id` varchar(64) NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_match_hour` (
  `id` int NOT NULL AUTO_INCREMENT,
  `enabled` boolean NOT NULL DEFAULT false,
  `started_at` timestamp NULL,
  `ends_at` timestamp NULL,
  `updated_by` int NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_month_votes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `utc_month` varchar(7) NOT NULL,
  `cause_id` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_month_votes_user_month_uidx` (`user_id`, `utc_month`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_quest_progress` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `utc_day` varchar(10) NOT NULL,
  `quest_id` varchar(32) NOT NULL,
  `completed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_quest_progress_uidx` (`user_id`, `utc_day`, `quest_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_raid_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `week_stamp` varchar(10) NOT NULL,
  `team_id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `points` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_raid_members_uidx` (`week_stamp`, `user_id`),
  KEY `charity_raid_members_team_idx` (`week_stamp`, `team_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_company_receipts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(200) NOT NULL,
  `destination` varchar(200) NOT NULL,
  `amount_note` varchar(120) NOT NULL,
  `photo_url` varchar(1000) NOT NULL,
  `notes` text NULL,
  `entered_by` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_company_receipts_created_idx` (`created_at`)
);
