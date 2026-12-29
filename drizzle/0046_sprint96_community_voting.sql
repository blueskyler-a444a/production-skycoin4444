CREATE TABLE IF NOT EXISTS `linked_chain_wallets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `chain` varchar(16) NOT NULL,
  `address` varchar(128) NOT NULL,
  `method` varchar(24) NOT NULL,
  `verified_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `linked_chain_wallets_user_chain_uidx` (`user_id`, `chain`),
  UNIQUE KEY `linked_chain_wallets_chain_address_uidx` (`chain`, `address`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wallet_link_challenges` (
  `id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `chain` varchar(16) NOT NULL,
  `address` varchar(128) NOT NULL,
  `nonce` varchar(64) NOT NULL,
  `message` text NOT NULL,
  `method` varchar(24) NOT NULL,
  `challenge_amount` varchar(32) NULL,
  `expires_at` timestamp NOT NULL,
  `consumed_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `wallet_link_challenges_user_idx` (`user_id`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wallet_balance_cache` (
  `user_id` int NOT NULL,
  `payload` json NOT NULL,
  `fetched_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_vote_settings` (
  `id` int NOT NULL,
  `cap_share_bps` int NOT NULL DEFAULT 1000,
  `proposal_reputation` int NOT NULL DEFAULT 25,
  `weight_sky444t` decimal(18,8) NOT NULL DEFAULT 1,
  `weight_doge` decimal(18,8) NOT NULL DEFAULT 1,
  `weight_trump` decimal(18,8) NOT NULL DEFAULT 1,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
INSERT INTO `community_vote_settings` (`id`, `cap_share_bps`, `proposal_reputation`, `weight_sky444t`, `weight_doge`, `weight_trump`)
VALUES (1, 1000, 25, 1, 1, 1)
ON DUPLICATE KEY UPDATE `id` = `id`;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_vote_polls` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(180) NOT NULL,
  `description` text NOT NULL,
  `category` varchar(24) NOT NULL,
  `status` varchar(24) NOT NULL,
  `starts_at` timestamp NOT NULL,
  `ends_at` timestamp NOT NULL,
  `created_by` int NOT NULL,
  `proposal_id` int NULL,
  `closed_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `community_vote_polls_status_idx` (`status`, `ends_at`),
  KEY `community_vote_polls_category_idx` (`category`, `status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_vote_options` (
  `id` int NOT NULL AUTO_INCREMENT,
  `poll_id` int NOT NULL,
  `label` varchar(160) NOT NULL,
  `sort_order` int NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `community_vote_options_poll_idx` (`poll_id`, `sort_order`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_vote_ballots` (
  `id` int NOT NULL AUTO_INCREMENT,
  `poll_id` int NOT NULL,
  `user_id` int NOT NULL,
  `option_id` int NOT NULL,
  `snapshot_json` json NOT NULL,
  `uncapped_weight` decimal(18,8) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_vote_ballots_poll_user_uidx` (`poll_id`, `user_id`),
  KEY `community_vote_ballots_poll_idx` (`poll_id`, `option_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_vote_proposals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(180) NOT NULL,
  `description` text NOT NULL,
  `category` varchar(24) NOT NULL,
  `options_json` json NOT NULL,
  `starts_at` timestamp NOT NULL,
  `ends_at` timestamp NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'pending',
  `reviewed_by` int NULL,
  `review_note` text NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `community_vote_proposals_status_idx` (`status`, `created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `community_vote_pulse_cards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `poll_id` int NOT NULL,
  `title` varchar(180) NOT NULL,
  `body` text NOT NULL,
  `href` varchar(180) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_vote_pulse_cards_poll_uidx` (`poll_id`)
);
