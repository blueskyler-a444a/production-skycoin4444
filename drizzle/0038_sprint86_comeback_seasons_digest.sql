CREATE TABLE IF NOT EXISTS `streak_vault_claims` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `utc_day` varchar(10) NOT NULL,
  `cycle` int NOT NULL,
  `day` int NOT NULL,
  `base_sky444t` int NOT NULL DEFAULT 0,
  `base_charity_xp` int NOT NULL DEFAULT 0,
  `multiplier_bps` int NOT NULL DEFAULT 100,
  `sky444t` int NOT NULL DEFAULT 0,
  `charity_xp` int NOT NULL DEFAULT 0,
  `days_away` int NOT NULL DEFAULT 1,
  `freeze_used` boolean NOT NULL DEFAULT false,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `streak_vault_claims_user_day_uidx` (`user_id`, `utc_day`),
  KEY `streak_vault_claims_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `player_presence` (
  `user_id` int NOT NULL,
  `last_seen_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_digest_at` timestamp NULL,
  `vault_day` varchar(10) NULL,
  `vault_days_away` int NOT NULL DEFAULT 1,
  `vault_multiplier_bps` int NOT NULL DEFAULT 100,
  `vault_freeze_used` boolean NOT NULL DEFAULT false,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `season_trophies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `week_stamp` varchar(10) NOT NULL,
  `trophy_id` varchar(32) NOT NULL,
  `tab_id` varchar(24) NOT NULL,
  `user_id` int NOT NULL,
  `rank` int NOT NULL DEFAULT 1,
  `score` int NOT NULL DEFAULT 0,
  `awarded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `season_trophies_week_trophy_user_uidx` (`week_stamp`, `trophy_id`, `user_id`),
  KEY `season_trophies_user_idx` (`user_id`, `awarded_at`),
  KEY `season_trophies_week_tab_idx` (`week_stamp`, `tab_id`, `rank`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_xp_ledger` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `amount` int NOT NULL,
  `source` varchar(32) NOT NULL,
  `source_ref` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_xp_ledger_source_uidx` (`source`, `source_ref`),
  KEY `charity_xp_ledger_user_idx` (`user_id`, `created_at`)
);
