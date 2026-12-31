CREATE TABLE `hope_ai_usage_events` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `request_id` varchar(36) NOT NULL,
  `user_id` int NULL,
  `feature` varchar(32) NOT NULL,
  `provider` varchar(32) NOT NULL,
  `model` varchar(96) NOT NULL,
  `input_tokens` int NOT NULL,
  `output_tokens` int NOT NULL,
  `total_tokens` int NOT NULL,
  `latency_ms` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `hope_ai_usage_events_pk` PRIMARY KEY (`id`),
  CONSTRAINT `hope_ai_usage_request_uidx` UNIQUE (`request_id`),
  INDEX `hope_ai_usage_user_created_idx` (`user_id`, `created_at`),
  INDEX `hope_ai_usage_feature_created_idx` (`feature`, `created_at`)
);
