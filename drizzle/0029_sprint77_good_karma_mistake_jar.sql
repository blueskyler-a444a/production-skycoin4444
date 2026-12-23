CREATE TABLE IF NOT EXISTS `good_karma_profiles` (
  `user_id` int NOT NULL,
  `karma_score` int NOT NULL DEFAULT 0,
  `rank_id` varchar(32) NOT NULL DEFAULT 'turning-it-around',
  `round_up_preference` varchar(16) NOT NULL DEFAULT 'off',
  `lifetime_charity_sky444t` int NOT NULL DEFAULT 0,
  `mistake_jar_drops` int NOT NULL DEFAULT 0,
  `good_deeds_completed` int NOT NULL DEFAULT 0,
  `cheers_given` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `good_karma_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `action` varchar(48) NOT NULL,
  `karma_awarded` int NOT NULL,
  `sky444t_amount` int NOT NULL DEFAULT 0,
  `cause_id` varchar(40) NULL,
  `ref` varchar(80) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `good_karma_events_user_idx` (`user_id`, `created_at`),
  KEY `good_karma_events_action_idx` (`action`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `mistake_jar_drops` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `amount` int NOT NULL,
  `cause_id` varchar(40) NOT NULL,
  `confession` varchar(280) NULL,
  `anonymous` boolean NOT NULL DEFAULT false,
  `karma_awarded` int NOT NULL DEFAULT 0,
  `cheer_count` int NOT NULL DEFAULT 0,
  `match_count` int NOT NULL DEFAULT 0,
  `matched_sky444t` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `mistake_jar_drops_created_idx` (`created_at`),
  KEY `mistake_jar_drops_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `mistake_jar_cheers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `drop_id` int NOT NULL,
  `user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `mistake_jar_cheers_uidx` (`drop_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `mistake_jar_matches` (
  `id` int NOT NULL AUTO_INCREMENT,
  `drop_id` int NOT NULL,
  `user_id` int NOT NULL,
  `amount` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `mistake_jar_matches_uidx` (`drop_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `charity_round_up_events` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `surface` varchar(32) NOT NULL,
  `base_amount` int NOT NULL,
  `extra_amount` int NOT NULL,
  `preference` varchar(16) NOT NULL,
  `karma_awarded` int NOT NULL DEFAULT 0,
  `ref` varchar(80) NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_round_up_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `good_deed_bounties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `creator_id` int NULL,
  `slug` varchar(64) NULL,
  `title` varchar(120) NOT NULL,
  `summary` varchar(280) NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'open',
  `completion_count` int NOT NULL DEFAULT 0,
  `upvote_count` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `good_deed_bounties_slug_uidx` (`slug`),
  KEY `good_deed_bounties_status_idx` (`status`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `good_deed_completions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bounty_id` int NOT NULL,
  `user_id` int NOT NULL,
  `note` varchar(240) NULL,
  `karma_awarded` int NOT NULL DEFAULT 0,
  `sky444t_awarded` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `good_deed_completions_uidx` (`bounty_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `good_deed_upvotes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bounty_id` int NOT NULL,
  `user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `good_deed_upvotes_uidx` (`bounty_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_cause_votes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `week_key` varchar(16) NOT NULL,
  `user_id` int NOT NULL,
  `cause_id` varchar(40) NOT NULL,
  `weight` int NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_cause_votes_uidx` (`week_key`, `user_id`),
  KEY `community_cause_votes_week_idx` (`week_key`, `cause_id`)
);
--> statement-breakpoint
INSERT INTO `good_deed_bounties` (`creator_id`, `slug`, `title`, `summary`, `status`)
VALUES
  (NULL, 'buy-stranger-coffee', 'Buy a stranger coffee', 'A small kindness with no strings attached.', 'open'),
  (NULL, 'clean-park-bench', 'Clean a park bench', 'Leave a public spot better than you found it.', 'open'),
  (NULL, 'call-your-grandma', 'Call your grandma', 'A check-in counts. Presence is a good deed.', 'open'),
  (NULL, 'help-new-coder', 'Help a new coder on Sky School', 'Answer one stuck question with patience.', 'open')
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);
