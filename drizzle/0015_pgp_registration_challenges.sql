CREATE TABLE IF NOT EXISTS `pgp_registration_challenges` (
  `id` varchar(64) NOT NULL,
  `username` varchar(32) NOT NULL,
  `fingerprint` varchar(64) NOT NULL,
  `public_key` text NOT NULL,
  `challenge` text NOT NULL,
  `expires_at` timestamp NOT NULL,
  `consumed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `pgp_registration_fingerprint_idx` (`fingerprint`),
  KEY `pgp_registration_expires_idx` (`expires_at`)
);
