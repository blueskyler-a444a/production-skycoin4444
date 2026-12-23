CREATE TABLE IF NOT EXISTS `universal_tips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sender_id` int NOT NULL,
  `recipient_id` int NOT NULL,
  `amount` int NOT NULL,
  `recipient_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `surface` varchar(32) NOT NULL,
  `target_id` varchar(64) NULL,
  `gift_badge` varchar(24) NULL,
  `note` varchar(240) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `universal_tips_recipient_idx` (`recipient_id`, `created_at`),
  KEY `universal_tips_sender_idx` (`sender_id`, `created_at`),
  KEY `universal_tips_surface_idx` (`surface`, `target_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `private_inbox_threads` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_low_id` int NOT NULL,
  `user_high_id` int NOT NULL,
  `last_message_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `private_inbox_pair_uidx` (`user_low_id`, `user_high_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `private_inbox_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `thread_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `recipient_id` int NOT NULL,
  `content` text NOT NULL,
  `ciphertext` text NULL,
  `encrypted` boolean NOT NULL DEFAULT false,
  `burn_after_reading` boolean NOT NULL DEFAULT false,
  `read_at` timestamp NULL DEFAULT NULL,
  `burned_at` timestamp NULL DEFAULT NULL,
  `pinned` boolean NOT NULL DEFAULT false,
  `kind` varchar(24) NOT NULL DEFAULT 'text',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `private_inbox_messages_thread_idx` (`thread_id`, `created_at`),
  KEY `private_inbox_messages_recipient_idx` (`recipient_id`, `read_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `webrtc_call_sessions` (
  `id` varchar(64) NOT NULL,
  `caller_id` int NOT NULL,
  `callee_id` int NOT NULL,
  `media` varchar(16) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'ringing',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `webrtc_call_callee_idx` (`callee_id`, `status`),
  KEY `webrtc_call_caller_idx` (`caller_id`, `status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `webrtc_call_signals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `call_id` varchar(64) NOT NULL,
  `sender_id` int NOT NULL,
  `kind` varchar(24) NOT NULL,
  `payload` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `webrtc_call_signals_call_idx` (`call_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `dating_profiles` (
  `user_id` int NOT NULL,
  `handle` varchar(50) NOT NULL,
  `bio` varchar(500) NOT NULL,
  `interests` varchar(240) NOT NULL,
  `vibe_tags` varchar(240) NOT NULL,
  `city` varchar(80) NOT NULL,
  `remote_ok` boolean NOT NULL DEFAULT true,
  `looking_for` varchar(80) NOT NULL,
  `opted_in` boolean NOT NULL DEFAULT false,
  `age_confirmed` boolean NOT NULL DEFAULT false,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `dating_profiles_opted_idx` (`opted_in`, `updated_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `dating_likes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `from_user_id` int NOT NULL,
  `to_user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `dating_likes_pair_uidx` (`from_user_id`, `to_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `dating_matches` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_low_id` int NOT NULL,
  `user_high_id` int NOT NULL,
  `thread_id` int NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `dating_matches_pair_uidx` (`user_low_id`, `user_high_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `dating_super_gifts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `from_user_id` int NOT NULL,
  `to_user_id` int NOT NULL,
  `amount` int NOT NULL,
  `gift_badge` varchar(24) NOT NULL,
  `note` varchar(240) NULL,
  `pinned` boolean NOT NULL DEFAULT true,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `dating_super_gifts_to_idx` (`to_user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_date_raffles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `host_user_id` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `experience` varchar(240) NOT NULL,
  `ticket_price` int NOT NULL DEFAULT 500,
  `status` varchar(24) NOT NULL DEFAULT 'open',
  `server_seed` varchar(64) NOT NULL,
  `server_seed_hash` varchar(64) NOT NULL,
  `client_seed` varchar(80) NULL,
  `draw_digest` varchar(64) NULL,
  `winner_user_id` int NULL,
  `entry_count` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `drawn_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `charity_date_raffles_host_idx` (`host_user_id`, `status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_date_raffle_entries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `raffle_id` int NOT NULL,
  `user_id` int NOT NULL,
  `amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `host_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `charity_date_raffle_entry_uidx` (`raffle_id`, `user_id`),
  KEY `charity_date_raffle_entries_raffle_idx` (`raffle_id`)
);
