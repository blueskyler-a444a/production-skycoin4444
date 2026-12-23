CREATE TABLE IF NOT EXISTS `user_preferences` (
  `user_id` int NOT NULL,
  `notify_tips` boolean NOT NULL DEFAULT true,
  `notify_follows` boolean NOT NULL DEFAULT true,
  `notify_messages` boolean NOT NULL DEFAULT true,
  `notify_system` boolean NOT NULL DEFAULT true,
  `privacy_mode` boolean NOT NULL DEFAULT false,
  `show_online_status` boolean NOT NULL DEFAULT true,
  `allow_dms` boolean NOT NULL DEFAULT true,
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `user_preferences_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
