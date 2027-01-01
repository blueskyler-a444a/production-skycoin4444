-- Wave 1 persistence (additive only, MANUAL migration 0058 - not journaled).
-- Do NOT auto-apply: journaling this broke CI migrate in PR #273.
-- Apply by hand in staging and verify per docs/STAGING_WAVE1_PERSISTENCE.md.
-- Simulated credits only; staging first, never production without approval/backup.
CREATE TABLE IF NOT EXISTS `wave1_ledger` (
  `id` varchar(64) NOT NULL,
  `user_id` varchar(64) NOT NULL,
  `area` enum('shop','identity','hope','community','skychat','skyschool','agents','charity') NOT NULL,
  `kind` enum('earn','spend','give','burn','treasury','refund','fee','charity-match') NOT NULL,
  `amount_credits` int NOT NULL,
  `reason` varchar(255) NOT NULL,
  `idempotency_key` varchar(128) NOT NULL,
  `order_id` varchar(64),
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `wave1_ledger_idempotency_uq` (`idempotency_key`),
  KEY `wave1_ledger_user_idx` (`user_id`,`created_at`),
  KEY `wave1_ledger_order_idx` (`order_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wave1_entitlements` (
  `id` varchar(64) NOT NULL,
  `user_id` varchar(64) NOT NULL,
  `area` enum('shop','identity','hope','community','skychat','skyschool','agents','charity') NOT NULL,
  `item_id` varchar(128) NOT NULL,
  `source_order_id` varchar(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `wave1_entitlements_order_item_uq` (`source_order_id`,`item_id`),
  KEY `wave1_entitlements_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wave1_agent_grants` (
  `id` varchar(64) NOT NULL,
  `user_id` varchar(64) NOT NULL,
  `agent_id` varchar(64) NOT NULL,
  `scope` enum('read','draft','routine-within-cap') NOT NULL,
  `cap_credits` int NOT NULL,
  `spent_credits` int NOT NULL DEFAULT 0,
  `expires_at` timestamp NOT NULL,
  `revoked_at` timestamp NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `wave1_agent_grants_user_idx` (`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wave1_receipts` (
  `id` varchar(64) NOT NULL,
  `area` enum('shop','identity','hope','community','skychat','skyschool','agents','charity') NOT NULL,
  `hash` varchar(64) NOT NULL,
  `prev_hash` varchar(64) NOT NULL,
  `payload` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `wave1_receipts_hash_uq` (`hash`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wave1_notifications` (
  `id` varchar(64) NOT NULL,
  `user_id` varchar(64) NOT NULL,
  `area` enum('shop','identity','hope','community','skychat','skyschool','agents','charity') NOT NULL,
  `kind` varchar(64) NOT NULL,
  `quiet_hours_respected` boolean NOT NULL DEFAULT true,
  `delivered` boolean NOT NULL DEFAULT false,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `wave1_notifications_user_idx` (`user_id`,`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `wave1_state_snapshots` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` varchar(64) NOT NULL,
  `namespace` varchar(64) NOT NULL,
  `version` int NOT NULL,
  `payload` json NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `wave1_snapshots_user_ns_uq` (`user_id`,`namespace`)
);
