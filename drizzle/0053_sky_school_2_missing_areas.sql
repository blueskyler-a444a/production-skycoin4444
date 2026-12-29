CREATE TABLE IF NOT EXISTS `sky_school_academy_certificates` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `track_id` varchar(64) NOT NULL,
  `display_name` varchar(120) NOT NULL,
  `verification_hash` varchar(80) NOT NULL,
  `issued_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sky_school_academy_certificates_hash_uidx` (`verification_hash`),
  UNIQUE KEY `sky_school_academy_certificates_user_track_uidx` (`user_id`, `track_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_event_rsvps` (
  `id` int NOT NULL AUTO_INCREMENT,
  `event_id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_event_rsvps_event_user_uidx` (`event_id`, `user_id`),
  KEY `community_event_rsvps_event_idx` (`event_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `support_tickets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int,
  `email` varchar(320) NOT NULL,
  `topic` varchar(64) NOT NULL,
  `message` text NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `support_tickets_user_idx` (`user_id`),
  KEY `support_tickets_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `creator_link_pages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `handle` varchar(50) NOT NULL,
  `headline` varchar(160) NOT NULL,
  `theme` varchar(32) NOT NULL DEFAULT 'cyber',
  `links_json` text NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `creator_link_pages_user_uidx` (`user_id`),
  UNIQUE KEY `creator_link_pages_handle_uidx` (`handle`)
);
