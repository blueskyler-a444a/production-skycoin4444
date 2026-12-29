CREATE TABLE IF NOT EXISTS `sky444t_idempotency` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `idempotency_key` varchar(80) NOT NULL,
  `action` varchar(32) NOT NULL,
  `result_json` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `sky444t_idempotency_id` PRIMARY KEY(`id`),
  CONSTRAINT `sky444t_idempotency_user_key_uidx` UNIQUE(`user_id`,`idempotency_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_audit_log` (
  `id` int AUTO_INCREMENT NOT NULL,
  `actor_user_id` int,
  `target_user_id` int,
  `action` varchar(48) NOT NULL,
  `amount` int NOT NULL DEFAULT 0,
  `ledger_ref` varchar(80),
  `detail` varchar(240),
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `sky444t_audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `sky444t_audit_actor_idx` ON `sky444t_audit_log` (`actor_user_id`);
--> statement-breakpoint
CREATE INDEX `sky444t_audit_target_idx` ON `sky444t_audit_log` (`target_user_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_account_freezes` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `frozen` boolean NOT NULL DEFAULT true,
  `reason` varchar(240) NOT NULL,
  `actor_user_id` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `sky444t_account_freezes_id` PRIMARY KEY(`id`),
  CONSTRAINT `sky444t_account_freezes_user_uidx` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_daily_usage` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `day_stamp` varchar(10) NOT NULL,
  `action` varchar(32) NOT NULL,
  `amount` int NOT NULL DEFAULT 0,
  `action_count` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `sky444t_daily_usage_id` PRIMARY KEY(`id`),
  CONSTRAINT `sky444t_daily_usage_uidx` UNIQUE(`user_id`,`day_stamp`,`action`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_wager_attestations` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `attested_adult` boolean NOT NULL DEFAULT true,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `sky444t_wager_attestations_id` PRIMARY KEY(`id`),
  CONSTRAINT `sky444t_wager_attestations_user_uidx` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_stake_positions` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `pool_id` varchar(32) NOT NULL,
  `amount` int NOT NULL,
  `apr_bps` int NOT NULL,
  `lock_days` int NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `rewards_claimed` int NOT NULL DEFAULT 0,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `unlocks_at` timestamp NOT NULL,
  CONSTRAINT `sky444t_stake_positions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `sky444t_stake_positions_user_idx` ON `sky444t_stake_positions` (`user_id`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky444t_swap_credits` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `t_credit_balance` int NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `sky444t_swap_credits_id` PRIMARY KEY(`id`),
  CONSTRAINT `sky444t_swap_credits_user_uidx` UNIQUE(`user_id`)
);
