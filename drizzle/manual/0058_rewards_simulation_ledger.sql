-- SKYCOIN4444 Sprint 107
-- MANUAL / REVIEW-ONLY DDL. Do not apply to production automatically.
-- This schema stores fictional off-chain points only; it is not a token ledger.
-- Apply only after schema review, backup, staging migration rehearsal, and approval.

CREATE TABLE IF NOT EXISTS `rewards_simulation_events` (
  `event_id` varchar(64) NOT NULL,
  `idempotency_key` varchar(120) NOT NULL,
  `account_ref` varchar(80) NOT NULL,
  `activity_code` varchar(48) NOT NULL,
  `points_delta` int NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'pending',
  `created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reviewed_at` timestamp(3) NULL,
  `reviewer_ref` varchar(80) NULL,
  `reason_code` varchar(64) NULL,
  `reverses_event_id` varchar(64) NULL,
  CONSTRAINT `rewards_sim_events_pk` PRIMARY KEY (`event_id`),
  CONSTRAINT `rewards_sim_events_idem_uidx` UNIQUE (`idempotency_key`),
  CONSTRAINT `rewards_sim_events_reversal_uidx` UNIQUE (`reverses_event_id`),
  CONSTRAINT `rewards_sim_events_reversal_fk`
    FOREIGN KEY (`reverses_event_id`) REFERENCES `rewards_simulation_events` (`event_id`),
  CONSTRAINT `rewards_sim_events_status_chk`
    CHECK (`status` IN ('pending', 'approved', 'rejected', 'reversed'))
);
--> statement-breakpoint
CREATE INDEX `rewards_sim_events_account_created_idx`
  ON `rewards_simulation_events` (`account_ref`, `created_at`);
--> statement-breakpoint
CREATE INDEX `rewards_sim_events_status_created_idx`
  ON `rewards_simulation_events` (`status`, `created_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `rewards_simulation_daily_usage` (
  `account_ref` varchar(80) NOT NULL,
  `activity_code` varchar(48) NOT NULL,
  `utc_day` date NOT NULL,
  `event_count` int NOT NULL DEFAULT 0,
  `updated_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT `rewards_sim_daily_usage_pk`
    PRIMARY KEY (`account_ref`, `activity_code`, `utc_day`),
  CONSTRAINT `rewards_sim_daily_usage_count_chk` CHECK (`event_count` >= 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `rewards_simulation_reviews` (
  `review_id` bigint NOT NULL AUTO_INCREMENT,
  `event_id` varchar(64) NOT NULL,
  `reviewer_ref` varchar(80) NOT NULL,
  `decision` varchar(16) NOT NULL,
  `reason_code` varchar(64) NOT NULL,
  `created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT `rewards_sim_reviews_pk` PRIMARY KEY (`review_id`),
  CONSTRAINT `rewards_sim_reviews_event_fk`
    FOREIGN KEY (`event_id`) REFERENCES `rewards_simulation_events` (`event_id`),
  CONSTRAINT `rewards_sim_reviews_decision_chk`
    CHECK (`decision` IN ('approve', 'reject', 'reverse'))
);
--> statement-breakpoint
CREATE INDEX `rewards_sim_reviews_event_created_idx`
  ON `rewards_simulation_reviews` (`event_id`, `created_at`);
