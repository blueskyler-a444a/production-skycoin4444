-- SKYCOIN4444 independent PGP identity authentication
CREATE TABLE IF NOT EXISTS `pgp_identities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `fingerprint` varchar(64) NOT NULL,
  `public_key` text NOT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pgp_identities_user_id_unique` (`user_id`),
  UNIQUE   KEY `pgp_identities_fingerprint_unique` (`fingerprint`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `pgp_login_challenges` (
  `id` varchar(64) NOT NULL,
  `user_id` int NOT NULL,
  `challenge` text NOT NULL,
  `expires_at` timestamp NOT NULL,
  `consumed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pgp_challenges_user_idx` (`user_id`),
  KEY `pgp_challenges_expires_idx` (`expires_at`)
);
