CREATE TABLE IF NOT EXISTS `charity_squads` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(48) NOT NULL,
  `tag` varchar(4) NOT NULL,
  `motto` varchar(160) NOT NULL,
  `color_accent` varchar(16) NOT NULL,
  `invite_code` varchar(16) NOT NULL,
  `captain_user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_squads_tag_uidx` (`tag`),
  UNIQUE KEY `charity_squads_invite_uidx` (`invite_code`),
  KEY `charity_squads_captain_idx` (`captain_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_squad_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `squad_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role` varchar(16) NOT NULL DEFAULT 'member',
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_squad_members_user_uidx` (`user_id`),
  UNIQUE KEY `charity_squad_members_squad_user_uidx` (`squad_id`, `user_id`),
  KEY `charity_squad_members_squad_idx` (`squad_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_squad_week_scores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `squad_id` int NOT NULL,
  `week_stamp` varchar(10) NOT NULL,
  `score` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_squad_week_scores_squad_week_uidx` (`squad_id`, `week_stamp`),
  KEY `charity_squad_week_scores_week_score_idx` (`week_stamp`, `score`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_squad_score_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `squad_id` int NOT NULL,
  `user_id` int NOT NULL,
  `week_stamp` varchar(10) NOT NULL,
  `source` varchar(32) NOT NULL,
  `source_ref` varchar(80) NOT NULL,
  `points` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_squad_score_events_source_uidx` (`source`, `source_ref`),
  KEY `charity_squad_score_events_squad_week_idx` (`squad_id`, `week_stamp`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_squad_week_awards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `week_stamp` varchar(10) NOT NULL,
  `squad_id` int NOT NULL,
  `rank` int NOT NULL,
  `score` int NOT NULL,
  `crown` boolean NOT NULL DEFAULT false,
  `xp_multiplier_bps` int NOT NULL DEFAULT 10000,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_squad_week_awards_week_squad_uidx` (`week_stamp`, `squad_id`),
  KEY `charity_squad_week_awards_week_rank_idx` (`week_stamp`, `rank`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `coop_mystery_chests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(16) NOT NULL,
  `creator_user_id` int NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'open',
  `expires_at` timestamp NOT NULL,
  `opened_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `coop_mystery_chests_code_uidx` (`code`),
  KEY `coop_mystery_chests_creator_idx` (`creator_user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `coop_mystery_chest_claims` (
  `id` int NOT NULL AUTO_INCREMENT,
  `chest_id` int NOT NULL,
  `user_id` int NOT NULL,
  `device_hash` varchar(64) NOT NULL,
  `ip_hash` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `coop_mystery_chest_claims_chest_user_uidx` (`chest_id`, `user_id`),
  UNIQUE KEY `coop_mystery_chest_claims_chest_device_uidx` (`chest_id`, `device_hash`),
  UNIQUE KEY `coop_mystery_chest_claims_chest_ip_uidx` (`chest_id`, `ip_hash`),
  KEY `coop_mystery_chest_claims_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `coop_mystery_chest_daily` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `utc_day` varchar(10) NOT NULL,
  `created_count` int NOT NULL DEFAULT 0,
  `claimed_count` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `coop_mystery_chest_daily_user_day_uidx` (`user_id`, `utc_day`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `coop_mystery_chest_referrals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `chest_code` varchar(16) NOT NULL,
  `referrer_user_id` int NOT NULL,
  `referred_user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `coop_mystery_chest_referrals_referred_uidx` (`referred_user_id`),
  KEY `coop_mystery_chest_referrals_referrer_idx` (`referrer_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `micro_bounties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `poster_id` int NOT NULL,
  `helper_id` int NULL,
  `title` varchar(80) NOT NULL,
  `description` varchar(800) NOT NULL,
  `category` varchar(32) NOT NULL,
  `reward_sky444t` int NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'open',
  `proof_text` varchar(1200) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `claimed_at` timestamp NULL,
  `submitted_at` timestamp NULL,
  `completed_at` timestamp NULL,
  `cancelled_at` timestamp NULL,
  PRIMARY KEY (`id`),
  KEY `micro_bounties_status_idx` (`status`, `created_at`),
  KEY `micro_bounties_poster_idx` (`poster_id`),
  KEY `micro_bounties_helper_idx` (`helper_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `micro_bounty_escrow_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bounty_id` int NOT NULL,
  `kind` varchar(16) NOT NULL,
  `amount_sky444t` int NOT NULL,
  `helper_amount` int NOT NULL DEFAULT 0,
  `charity_amount` int NOT NULL DEFAULT 0,
  `platform_amount` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `micro_bounty_escrow_events_bounty_idx` (`bounty_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_impact_receipts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `batch_id` varchar(48) NOT NULL,
  `category` varchar(48) NOT NULL,
  `region_id` varchar(32) NOT NULL,
  `region_label` varchar(80) NOT NULL,
  `amount_sky444t` int NOT NULL DEFAULT 0,
  `impact_points` int NOT NULL DEFAULT 0,
  `payload_json` text NOT NULL,
  `sha256` varchar(64) NOT NULL,
  `pgp_signature` text NULL,
  `pgp_public_key` text NULL,
  `signed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_impact_receipts_batch_uidx` (`batch_id`),
  UNIQUE KEY `charity_impact_receipts_sha_uidx` (`sha256`),
  KEY `charity_impact_receipts_category_idx` (`category`, `signed_at`)
);
