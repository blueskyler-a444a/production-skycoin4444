CREATE TABLE IF NOT EXISTS `msg2_group_rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `invite_code` varchar(32) NOT NULL,
  `created_by` int NOT NULL,
  `vanish_seconds` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `msg2_group_rooms_invite_uidx` (`invite_code`),
  KEY `msg2_group_rooms_creator_idx` (`created_by`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `msg2_group_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role` varchar(16) NOT NULL DEFAULT 'member',
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `msg2_group_members_room_user_uidx` (`room_id`, `user_id`),
  KEY `msg2_group_members_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `msg2_group_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `kind` varchar(24) NOT NULL DEFAULT 'text',
  `content` text NOT NULL,
  `voice_payload` mediumtext NULL,
  `duration_ms` int NULL,
  `vanish_seconds` int NOT NULL DEFAULT 0,
  `read_at` timestamp NULL DEFAULT NULL,
  `burned_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `msg2_group_messages_room_idx` (`room_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `msg2_message_reactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `scope` varchar(16) NOT NULL,
  `message_id` int NOT NULL,
  `user_id` int NOT NULL,
  `emoji` varchar(16) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `msg2_message_reactions_uidx` (`scope`, `message_id`, `user_id`, `emoji`),
  KEY `msg2_message_reactions_message_idx` (`scope`, `message_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `msg2_typing` (
  `id` int NOT NULL AUTO_INCREMENT,
  `scope` varchar(16) NOT NULL,
  `scope_id` int NOT NULL,
  `user_id` int NOT NULL,
  `expires_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `msg2_typing_uidx` (`scope`, `scope_id`, `user_id`),
  KEY `msg2_typing_scope_idx` (`scope`, `scope_id`, `expires_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `msg2_party_calls` (
  `id` varchar(64) NOT NULL,
  `room_id` int NOT NULL,
  `host_id` int NOT NULL,
  `media` varchar(16) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'live',
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ended_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `msg2_party_calls_room_idx` (`room_id`, `status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `msg2_party_signals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `call_id` varchar(64) NOT NULL,
  `sender_id` int NOT NULL,
  `target_id` int NOT NULL,
  `kind` varchar(24) NOT NULL,
  `payload` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `msg2_party_signals_call_idx` (`call_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `arcade_fair_seeds` (
  `user_id` int NOT NULL,
  `server_seed` varchar(128) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `client_seed` varchar(64) NOT NULL,
  `nonce` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `arcade_rounds` (
  `id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `game` varchar(24) NOT NULL,
  `wager` int NOT NULL,
  `charity_amount` int NOT NULL,
  `platform_amount` int NOT NULL DEFAULT 0,
  `payout` int NOT NULL DEFAULT 0,
  `status` varchar(24) NOT NULL,
  `client_seed` varchar(64) NOT NULL,
  `server_seed` varchar(128) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `nonce` int NOT NULL,
  `outcome_json` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `settled_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `arcade_rounds_user_idx` (`user_id`, `created_at`),
  KEY `arcade_rounds_game_idx` (`game`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `arcade_coinflip_challenges` (
  `id` varchar(64) NOT NULL,
  `creator_id` int NOT NULL,
  `opponent_id` int NULL,
  `stake` int NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'open',
  `winner_id` int NULL,
  `invite_thread_id` int NULL,
  `invite_room_id` int NULL,
  `server_seed` varchar(128) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `client_seed` varchar(64) NOT NULL,
  `nonce` int NOT NULL DEFAULT 1,
  `result_side` varchar(8) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `settled_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `arcade_coinflip_status_idx` (`status`, `created_at`),
  KEY `arcade_coinflip_creator_idx` (`creator_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `arcade_trivia_runs` (
  `id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `day_stamp` varchar(10) NOT NULL,
  `score` int NOT NULL DEFAULT 0,
  `correct` int NOT NULL DEFAULT 0,
  `streak` int NOT NULL DEFAULT 0,
  `payout` int NOT NULL DEFAULT 0,
  `charity_xp` int NOT NULL DEFAULT 0,
  `questions_json` text NOT NULL,
  `answers_json` text NULL,
  `status` varchar(24) NOT NULL DEFAULT 'live',
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `settled_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `arcade_trivia_user_day_idx` (`user_id`, `day_stamp`),
  KEY `arcade_trivia_day_score_idx` (`day_stamp`, `score`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_lte_progress` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `track_id` varchar(32) NOT NULL,
  `lesson_id` varchar(64) NOT NULL,
  `hearts` int NOT NULL DEFAULT 5,
  `xp` int NOT NULL DEFAULT 0,
  `streak_days` int NOT NULL DEFAULT 0,
  `last_study_day` varchar(10) NULL,
  `completed` boolean NOT NULL DEFAULT false,
  `completed_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_lte_progress_uidx` (`user_id`, `lesson_id`),
  KEY `sky_school_lte_progress_track_idx` (`user_id`, `track_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_lte_certificates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `track_id` varchar(32) NOT NULL,
  `badge_tier` varchar(24) NOT NULL,
  `verification_hash` varchar(80) NOT NULL,
  `pgp_fingerprint` varchar(64) NULL,
  `issued_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_lte_certificates_uidx` (`user_id`, `track_id`),
  UNIQUE KEY `sky_school_lte_certificates_hash_uidx` (`verification_hash`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `viral_share_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `kind` varchar(32) NOT NULL,
  `headline` varchar(240) NOT NULL,
  `referral_handle` varchar(50) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `viral_share_events_user_idx` (`user_id`, `created_at`)
);
