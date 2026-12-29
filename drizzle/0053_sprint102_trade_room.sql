CREATE TABLE IF NOT EXISTS `trade_room_accounts` (
  `token` varchar(80) NOT NULL,
  `user_id` int NULL,
  `handle` varchar(64) NOT NULL,
  `state_json` text NOT NULL,
  `day_pnl` int NOT NULL DEFAULT 0,
  `week_pnl` int NOT NULL DEFAULT 0,
  `day_stamp` varchar(10) NOT NULL,
  `week_stamp` varchar(10) NOT NULL,
  `badges_json` text NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`token`),
  KEY `trade_room_accounts_user_idx` (`user_id`),
  KEY `trade_room_accounts_week_idx` (`week_stamp`, `week_pnl`),
  KEY `trade_room_accounts_day_idx` (`day_stamp`, `day_pnl`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `trade_room_chat` (
  `id` varchar(24) NOT NULL,
  `handle` varchar(64) NOT NULL,
  `body` varchar(280) NOT NULL,
  `kind` varchar(16) NOT NULL,
  `trade_id` varchar(80) NULL,
  `reactions_json` text NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `trade_room_chat_created_idx` (`created_at`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `trade_room_presence` (
  `visitor_id` varchar(80) NOT NULL,
  `handle` varchar(64) NOT NULL,
  `last_seen` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`visitor_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `trade_room_charity_picks` (
  `week_stamp` varchar(10) NOT NULL,
  `handle` varchar(64) NOT NULL,
  `cause_id` varchar(64) NOT NULL,
  `cause_name` varchar(96) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`week_stamp`)
);
