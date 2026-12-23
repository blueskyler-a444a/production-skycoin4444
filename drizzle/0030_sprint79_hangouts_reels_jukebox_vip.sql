CREATE TABLE IF NOT EXISTS `hangout_rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(80) NOT NULL,
  `title` varchar(120) NOT NULL,
  `topic` varchar(240) NOT NULL,
  `category` varchar(40) NOT NULL,
  `host_user_id` int NOT NULL,
  `host_name` varchar(80) NOT NULL,
  `age_gated` boolean NOT NULL DEFAULT false,
  `jukebox_split` varchar(16) NOT NULL DEFAULT 'creator',
  `listener_count` int NOT NULL DEFAULT 0,
  `speaker_count` int NOT NULL DEFAULT 1,
  `tip_total` int NOT NULL DEFAULT 0,
  `status` varchar(16) NOT NULL DEFAULT 'live',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hangout_rooms_slug_uidx` (`slug`),
  KEY `hangout_rooms_category_idx` (`category`, `status`),
  KEY `hangout_rooms_host_idx` (`host_user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hangout_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `user_id` int NOT NULL,
  `display_name` varchar(80) NOT NULL,
  `role` varchar(16) NOT NULL DEFAULT 'listener',
  `age_confirmed` boolean NOT NULL DEFAULT false,
  `joined_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hangout_members_room_user_uidx` (`room_id`, `user_id`),
  KEY `hangout_members_room_role_idx` (`room_id`, `role`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hangout_chat_messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `user_id` int NOT NULL,
  `display_name` varchar(80) NOT NULL,
  `body` varchar(240) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `hangout_chat_room_idx` (`room_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hangout_reactions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `user_id` int NOT NULL,
  `emoji` varchar(8) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `hangout_reactions_room_idx` (`room_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hangout_signals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `target_id` int NULL,
  `kind` varchar(24) NOT NULL,
  `payload` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `hangout_signals_room_idx` (`room_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hangout_room_tips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `sender_id` int NOT NULL,
  `recipient_id` int NOT NULL,
  `amount` int NOT NULL,
  `recipient_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `client_request_id` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `hangout_room_tips_idempotency_uidx` (`sender_id`, `client_request_id`),
  KEY `hangout_room_tips_room_idx` (`room_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_reels` (
  `id` varchar(64) NOT NULL,
  `creator_id` int NOT NULL,
  `creator_name` varchar(80) NOT NULL,
  `caption` varchar(240) NOT NULL,
  `video_url` varchar(512) NOT NULL,
  `poster` varchar(120) NOT NULL,
  `tip_total` int NOT NULL DEFAULT 0,
  `comment_count` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sky_reels_creator_idx` (`creator_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_reel_comments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reel_id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `display_name` varchar(80) NOT NULL,
  `body` varchar(240) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `sky_reel_comments_reel_idx` (`reel_id`, `id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_reel_tips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reel_id` varchar(64) NOT NULL,
  `sender_id` int NOT NULL,
  `recipient_id` int NOT NULL,
  `amount` int NOT NULL,
  `recipient_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `client_request_id` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_reel_tips_idempotency_uidx` (`sender_id`, `client_request_id`),
  KEY `sky_reel_tips_reel_idx` (`reel_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `jukebox_queue_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `queued_by` int NOT NULL,
  `title` varchar(120) NOT NULL,
  `media_url` varchar(512) NOT NULL,
  `upvotes` int NOT NULL DEFAULT 0,
  `boost_sky444t` int NOT NULL DEFAULT 0,
  `score` int NOT NULL DEFAULT 0,
  `bumped` boolean NOT NULL DEFAULT false,
  `status` varchar(16) NOT NULL DEFAULT 'queued',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `jukebox_queue_room_idx` (`room_id`, `status`, `score`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `jukebox_tips` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `item_id` int NULL,
  `sender_id` int NOT NULL,
  `amount` int NOT NULL,
  `recipient_amount` int NOT NULL,
  `platform_amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `action` varchar(16) NOT NULL,
  `client_request_id` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `jukebox_tips_idempotency_uidx` (`sender_id`, `client_request_id`),
  KEY `jukebox_tips_room_idx` (`room_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `jukebox_votes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `jukebox_votes_item_user_uidx` (`item_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `creator_vip_clubs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `creator_id` int NOT NULL,
  `name` varchar(80) NOT NULL,
  `perks_json` text NOT NULL,
  `monthly_pass_sky444t` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `creator_vip_clubs_creator_uidx` (`creator_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `creator_vip_memberships` (
  `id` int NOT NULL AUTO_INCREMENT,
  `club_id` int NOT NULL,
  `creator_id` int NOT NULL,
  `user_id` int NOT NULL,
  `amount` int NOT NULL,
  `creator_amount` int NOT NULL,
  `charity_amount` int NOT NULL,
  `client_request_id` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `creator_vip_memberships_club_user_uidx` (`club_id`, `user_id`),
  UNIQUE KEY `creator_vip_memberships_idempotency_uidx` (`user_id`, `client_request_id`),
  KEY `creator_vip_memberships_creator_idx` (`creator_id`, `amount`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `creator_vip_updates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `club_id` int NOT NULL,
  `creator_id` int NOT NULL,
  `body` varchar(500) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `creator_vip_updates_club_idx` (`club_id`, `id`)
);
