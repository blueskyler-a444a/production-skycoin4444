-- Create schema tables that existed in drizzle/schema.ts but were never added to the migration journal.
CREATE TABLE IF NOT EXISTS `ai_agent_activity` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agent_id` varchar(50) NOT NULL,
	`activity_type` enum('signal_generated','stat_updated','feed_posted','rarity_evaluated','momentum_calculated','sentiment_analyzed','investor_welcomed','trend_detected','alert_raised') NOT NULL,
	`summary` varchar(500) NOT NULL,
	`metadata` json DEFAULT ('{}'),
	`impact_score` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_agent_activity_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ai_market_agents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agent_id` varchar(50) NOT NULL,
	`name` varchar(100) NOT NULL,
	`role` varchar(100) NOT NULL,
	`persona` text NOT NULL,
	`avatar_emoji` varchar(10) NOT NULL,
	`accent_color` varchar(30) NOT NULL,
	`specialty` varchar(100) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`total_signals` int NOT NULL DEFAULT 0,
	`accuracy` decimal(5,2) NOT NULL DEFAULT '0.00',
	`last_active_at` timestamp NOT NULL DEFAULT (now()),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_market_agents_id` PRIMARY KEY(`id`),
	CONSTRAINT `ai_market_agents_agent_id_unique` UNIQUE(`agent_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ai_market_listings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sellerId` int NOT NULL,
	`kind` enum('agent','prompt','workflow','template','automation') NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`content` text,
	`priceCents` int NOT NULL DEFAULT 0,
	`tags` json,
	`sales` int NOT NULL DEFAULT 0,
	`ratingSum` int NOT NULL DEFAULT 0,
	`ratingCount` int NOT NULL DEFAULT 0,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_market_listings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ai_market_purchases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`listingId` int NOT NULL,
	`buyerId` int NOT NULL,
	`pricePaidCents` int NOT NULL DEFAULT 0,
	`rated` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_market_purchases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `audit_ledger` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`eventType` varchar(80) NOT NULL,
	`userId` int,
	`payload` json,
	`traceId` varchar(128) NOT NULL,
	`occurredAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_ledger_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `custody_wallets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`address` varchar(42) NOT NULL,
	`derivation_path` varchar(64) NOT NULL,
	`chain_id` int NOT NULL DEFAULT 1,
	`chain_name` varchar(32) NOT NULL DEFAULT 'ethereum',
	`wallet_type` enum('hd','imported','multisig') NOT NULL DEFAULT 'hd',
	`label` varchar(64),
	`is_primary` boolean NOT NULL DEFAULT false,
	`last_known_nonce` int NOT NULL DEFAULT 0,
	`cached_balance_wei` varchar(78) DEFAULT '0',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `custody_wallets_id` PRIMARY KEY(`id`),
	CONSTRAINT `custody_wallets_address_idx` UNIQUE(`address`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `daily_rarity_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`date` varchar(10) NOT NULL,
	`rarity_status` enum('common','uncommon','rare','epic','legendary') NOT NULL,
	`rarity_label` varchar(100) NOT NULL,
	`rarity_score` int NOT NULL,
	`momentum_score` int NOT NULL,
	`sentiment_score` int NOT NULL,
	`total_raised_usd` decimal(18,2) NOT NULL,
	`total_investors` int NOT NULL,
	`token_price_usd` decimal(18,6) NOT NULL,
	`agent_summary` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_rarity_snapshots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `fraud_signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`signalType` varchar(60) NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'low',
	`details` json,
	`resolved` boolean NOT NULL DEFAULT false,
	`detectedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fraud_signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `game_achievements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`achievement_id` varchar(100) NOT NULL,
	`achievement_name` varchar(200) NOT NULL,
	`description` text,
	`rarity` enum('common','rare','epic','legendary') DEFAULT 'common',
	`reward_sky` decimal(18,8) DEFAULT '0',
	`unlocked_at` timestamp DEFAULT (now()),
	CONSTRAINT `game_achievements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `game_leaderboard_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`game_id` varchar(50) NOT NULL,
	`score` int DEFAULT 0,
	`rank` int DEFAULT 0,
	`period` varchar(20) DEFAULT 'all_time',
	`recorded_at` timestamp DEFAULT (now()),
	CONSTRAINT `game_leaderboard_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `game_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`game_id` varchar(50) NOT NULL,
	`game_name` varchar(100) NOT NULL,
	`score` int DEFAULT 0,
	`level` int DEFAULT 1,
	`duration` int DEFAULT 0,
	`reward_earned` decimal(18,8) DEFAULT '0',
	`reward_token` varchar(20) DEFAULT 'SKY444',
	`reward_claimed` boolean DEFAULT false,
	`status` enum('active','completed','abandoned') DEFAULT 'completed',
	`metadata` text,
	`started_at` timestamp DEFAULT (now()),
	`ended_at` timestamp,
	CONSTRAINT `game_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `hope_ai_chat_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`role` enum('user','assistant') NOT NULL,
	`content` text NOT NULL,
	`tone` varchar(64),
	`emotionalState` varchar(64),
	`sessionId` varchar(128),
	`createdAt` bigint NOT NULL DEFAULT 0,
	CONSTRAINT `hope_ai_chat_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `ico_investor_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`total_raised_usd` decimal(18,2) NOT NULL DEFAULT '500000.00',
	`total_investors` int NOT NULL DEFAULT 1247,
	`token_price_usd` decimal(18,6) NOT NULL DEFAULT '0.005000',
	`tokens_sold` decimal(28,8) NOT NULL DEFAULT '100000000.00000000',
	`tokens_remaining` decimal(28,8) NOT NULL DEFAULT '900000000.00000000',
	`hard_cap_usd` decimal(18,2) NOT NULL DEFAULT '9500000.00',
	`soft_cap_usd` decimal(18,2) NOT NULL DEFAULT '500000.00',
	`soft_cap_reached` boolean NOT NULL DEFAULT true,
	`current_round` varchar(30) NOT NULL DEFAULT 'Seed Round',
	`round_bonus` int NOT NULL DEFAULT 40,
	`rarity_status` enum('common','uncommon','rare','epic','legendary') NOT NULL DEFAULT 'rare',
	`rarity_label` varchar(100) NOT NULL DEFAULT 'Rare Opportunity',
	`rarity_score` int NOT NULL DEFAULT 72,
	`momentum_score` int NOT NULL DEFAULT 68,
	`sentiment_score` int NOT NULL DEFAULT 74,
	`trend_direction` enum('up','down','sideways') NOT NULL DEFAULT 'up',
	`price_change_24h` decimal(8,4) NOT NULL DEFAULT '0.0000',
	`volume_usd_24h` decimal(18,2) NOT NULL DEFAULT '0.00',
	`reward_pool_sky` decimal(28,8) NOT NULL DEFAULT '50000000.00000000',
	`reward_distributed` decimal(28,8) NOT NULL DEFAULT '0.00000000',
	`reward_apy` decimal(8,2) NOT NULL DEFAULT '44.00',
	`last_agent_cycle_at` timestamp NOT NULL DEFAULT (now()),
	`last_rarity_update_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ico_investor_stats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `language_exchange_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`date` varchar(10) NOT NULL,
	`total_partners` int NOT NULL DEFAULT 0,
	`total_sessions` int NOT NULL DEFAULT 0,
	`total_minutes` int NOT NULL DEFAULT 0,
	`total_bounties` int NOT NULL DEFAULT 0,
	`total_teachers` int NOT NULL DEFAULT 0,
	`total_earnings` int NOT NULL DEFAULT 0,
	`average_rating` decimal(3,2) DEFAULT '0',
	`top_languages` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `language_exchange_stats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `language_partner_favorites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`partner_id` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `language_partner_favorites_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `language_partners` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`native_language` varchar(50) NOT NULL,
	`learning_languages` json NOT NULL,
	`proficiency_level` enum('beginner','intermediate','advanced','fluent','native') NOT NULL DEFAULT 'beginner',
	`bio` text,
	`interests` json,
	`availability` varchar(255),
	`timezone` varchar(50),
	`rating` decimal(3,2) DEFAULT '0',
	`review_count` int NOT NULL DEFAULT 0,
	`session_count` int NOT NULL DEFAULT 0,
	`total_hours` int NOT NULL DEFAULT 0,
	`is_teacher` boolean NOT NULL DEFAULT false,
	`teacher_rate` int,
	`certifications` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `language_partners_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `market_signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agent_id` varchar(50) NOT NULL,
	`signal_type` enum('buy','sell','hold','accumulate','watch','alert') NOT NULL,
	`strength` enum('weak','moderate','strong','critical') NOT NULL DEFAULT 'moderate',
	`title` varchar(200) NOT NULL,
	`commentary` text NOT NULL,
	`target_asset` varchar(50) NOT NULL DEFAULT 'SKY444',
	`price_target` decimal(18,6),
	`confidence_score` int NOT NULL DEFAULT 70,
	`momentum_delta` decimal(8,4) DEFAULT '0.0000',
	`tags` json DEFAULT ('[]'),
	`is_public` boolean NOT NULL DEFAULT true,
	`posted_to_feed` boolean NOT NULL DEFAULT false,
	`feed_post_id` int,
	`expires_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `market_signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `mission_steps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`missionId` int NOT NULL,
	`ordinal` int NOT NULL DEFAULT 0,
	`title` varchar(200) NOT NULL,
	`detail` text,
	`done` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `mission_steps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `missions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`category` enum('skill','language','startup','career','fitness','custom') NOT NULL DEFAULT 'skill',
	`description` text,
	`status` enum('active','completed','paused','abandoned') NOT NULL DEFAULT 'active',
	`progress` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `missions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `on_chain_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`wallet_id` int NOT NULL,
	`tx_hash` varchar(66),
	`chain_id` int NOT NULL,
	`from_address` varchar(42) NOT NULL,
	`to_address` varchar(42) NOT NULL,
	`value_wei` varchar(78) NOT NULL DEFAULT '0',
	`gas_limit` varchar(20),
	`gas_price` varchar(30),
	`max_fee_per_gas` varchar(30),
	`max_priority_fee_per_gas` varchar(30),
	`nonce` int,
	`token_contract` varchar(42),
	`token_symbol` varchar(20),
	`token_amount` varchar(78),
	`token_decimals` int,
	`status` enum('unsigned','signed','broadcast','confirmed','failed','dropped') NOT NULL DEFAULT 'unsigned',
	`block_number` int,
	`block_timestamp` timestamp,
	`confirmations` int NOT NULL DEFAULT 0,
	`signed_tx_hex` text,
	`error_message` varchar(500),
	`internal_note` varchar(200),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `on_chain_transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `opportunities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postedBy` int,
	`type` enum('job','project','investor','cofounder','mentor','study_partner','language_partner','gig') NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`skills` json,
	`tags` json,
	`location` varchar(120),
	`remote` boolean NOT NULL DEFAULT true,
	`compensation` varchar(120),
	`status` enum('open','closed','filled') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `opportunities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `opportunity_matches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`opportunityId` int NOT NULL,
	`score` int NOT NULL DEFAULT 0,
	`reasoning` text,
	`status` enum('suggested','saved','applied','dismissed') NOT NULL DEFAULT 'suggested',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `opportunity_matches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `practice_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`student_id` int NOT NULL,
	`teacher_id` int NOT NULL,
	`source_language` varchar(50) NOT NULL,
	`target_language` varchar(50) NOT NULL,
	`topic` varchar(255),
	`notes` text,
	`scheduled_at` timestamp NOT NULL,
	`started_at` timestamp,
	`ended_at` timestamp,
	`duration` int,
	`status` enum('scheduled','in_progress','completed','cancelled') NOT NULL DEFAULT 'scheduled',
	`rating` int,
	`feedback` text,
	`recording_url` text,
	`transcript_url` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `practice_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `progress_tracking` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`language` varchar(50) NOT NULL,
	`daily_streak` int NOT NULL DEFAULT 0,
	`total_minutes` int NOT NULL DEFAULT 0,
	`sessions_completed` int NOT NULL DEFAULT 0,
	`words_learned` int NOT NULL DEFAULT 0,
	`skill_level` enum('beginner','elementary','intermediate','upper_intermediate','advanced','mastery') NOT NULL DEFAULT 'beginner',
	`last_activity_at` timestamp,
	`milestones` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `progress_tracking_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `rate_limit_buckets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`action` varchar(60) NOT NULL,
	`count` int NOT NULL DEFAULT 0,
	`windowStart` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rate_limit_buckets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `reputation_scores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`learningScore` int NOT NULL DEFAULT 0,
	`builderScore` int NOT NULL DEFAULT 0,
	`teachingScore` int NOT NULL DEFAULT 0,
	`communityScore` int NOT NULL DEFAULT 0,
	`trustScore` int NOT NULL DEFAULT 50,
	`overall` int NOT NULL DEFAULT 0,
	`breakdown` json,
	`computedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reputation_scores_id` PRIMARY KEY(`id`),
	CONSTRAINT `reputation_scores_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_certificates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`course_id` int NOT NULL,
	`certificate_hash` varchar(100) NOT NULL,
	`issued_at` timestamp DEFAULT (now()),
	CONSTRAINT `sky_school_certificates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_courses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`category` varchar(100) DEFAULT 'general',
	`level` enum('beginner','intermediate','advanced') DEFAULT 'beginner',
	`instructor_id` int,
	`instructor_name` varchar(100) DEFAULT 'HOPE AI',
	`thumbnail_url` varchar(500),
	`total_lessons` int DEFAULT 0,
	`duration_minutes` int DEFAULT 60,
	`reward_sky` decimal(18,8) DEFAULT '0',
	`enrolled_count` int DEFAULT 0,
	`rating` decimal(3,2) DEFAULT '0',
	`is_free` boolean DEFAULT true,
	`price` decimal(18,8) DEFAULT '0',
	`status` enum('draft','published','archived') DEFAULT 'published',
	`tags` text,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sky_school_courses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_enrollments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`course_id` int NOT NULL,
	`progress` int DEFAULT 0,
	`completed_lessons` int DEFAULT 0,
	`last_lesson_id` int,
	`completed_at` timestamp,
	`reward_claimed` boolean DEFAULT false,
	`enrolled_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sky_school_enrollments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sky_school_lessons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`course_id` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`content` text,
	`video_url` varchar(500),
	`duration_minutes` int DEFAULT 10,
	`order_index` int DEFAULT 0,
	`type` enum('video','text','quiz','code') DEFAULT 'text',
	`created_at` timestamp DEFAULT (now()),
	CONSTRAINT `sky_school_lessons_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `startup_blueprints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`idea` text NOT NULL,
	`name` varchar(160),
	`tagline` varchar(240),
	`businessPlan` json,
	`branding` json,
	`marketing` json,
	`mvpRoadmap` json,
	`teamPlan` json,
	`status` enum('draft','generated','launched') NOT NULL DEFAULT 'generated',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `startup_blueprints_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `teacher_bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`student_id` int NOT NULL,
	`teacher_id` int NOT NULL,
	`start_time` timestamp NOT NULL,
	`duration` int NOT NULL,
	`topic` varchar(255),
	`notes` text,
	`status` enum('pending','confirmed','completed','cancelled') NOT NULL DEFAULT 'pending',
	`payment_status` enum('pending','paid','refunded') NOT NULL DEFAULT 'pending',
	`stripe_payment_intent_id` varchar(255),
	`amount` int NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teacher_bookings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `teacher_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`language` varchar(50) NOT NULL,
	`proficiency` enum('native','fluent','advanced','intermediate') NOT NULL DEFAULT 'fluent',
	`hourly_rate` int NOT NULL,
	`bio` text,
	`specialties` json,
	`certifications` json,
	`availability` varchar(255),
	`rating` decimal(3,2) DEFAULT '0',
	`review_count` int NOT NULL DEFAULT 0,
	`total_students` int NOT NULL DEFAULT 0,
	`total_hours_taught` int NOT NULL DEFAULT 0,
	`total_earnings` int NOT NULL DEFAULT 0,
	`stripe_account_id` varchar(255),
	`response_time` varchar(50),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teacher_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `teacher_profiles_user_id_unique` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `teacher_reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`teacher_id` int NOT NULL,
	`student_id` int NOT NULL,
	`session_id` int,
	`rating` int NOT NULL,
	`comment` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `teacher_reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `token_emission_caps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`token` varchar(20) NOT NULL,
	`dailyCap` decimal(24,8) NOT NULL,
	`emittedToday` decimal(24,8) NOT NULL DEFAULT '0',
	`totalSupply` decimal(24,8) NOT NULL DEFAULT '0',
	`supplyCap` decimal(24,8),
	`lastResetAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `token_emission_caps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `token_market_state` (
	`id` int AUTO_INCREMENT NOT NULL,
	`token` varchar(20) NOT NULL,
	`baseValue` decimal(24,8) NOT NULL DEFAULT '1',
	`currentPrice` decimal(24,8) NOT NULL DEFAULT '1',
	`demandIndex` decimal(10,4) NOT NULL DEFAULT '1',
	`supplyIndex` decimal(10,4) NOT NULL DEFAULT '1',
	`stabilityFactor` decimal(5,4) NOT NULL DEFAULT '0.9500',
	`volatilityScore` decimal(5,4) NOT NULL DEFAULT '0.1000',
	`volume24h` decimal(24,8) NOT NULL DEFAULT '0',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `token_market_state_id` PRIMARY KEY(`id`),
	CONSTRAINT `token_market_state_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `translation_bounties` (
	`id` int AUTO_INCREMENT NOT NULL,
	`created_by` int NOT NULL,
	`source_language` varchar(50) NOT NULL,
	`target_language` varchar(50) NOT NULL,
	`content` text NOT NULL,
	`difficulty` enum('easy','medium','hard') NOT NULL DEFAULT 'medium',
	`reward` int NOT NULL,
	`status` enum('open','in_progress','completed','cancelled') NOT NULL DEFAULT 'open',
	`completed_by` int,
	`completed_at` timestamp,
	`translation` text,
	`quality_score` decimal(3,2),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `translation_bounties_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `translation_cache` (
	`id` int AUTO_INCREMENT NOT NULL,
	`source_text` text NOT NULL,
	`source_language` varchar(50) NOT NULL,
	`target_language` varchar(50) NOT NULL,
	`translated_text` text NOT NULL,
	`confidence` decimal(3,2) NOT NULL,
	`accuracy` int,
	`fluency` int,
	`terminology` int,
	`hit_count` int NOT NULL DEFAULT 1,
	`last_used_at` timestamp NOT NULL DEFAULT (now()),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`expires_at` timestamp,
	CONSTRAINT `translation_cache_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `twin_facts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`kind` enum('goal','project','preference','finance','learning','fact','event') NOT NULL DEFAULT 'fact',
	`content` text NOT NULL,
	`source` varchar(64) NOT NULL DEFAULT 'chat',
	`confidence` int NOT NULL DEFAULT 80,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `twin_facts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `twin_memory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`summary` text,
	`goals` json,
	`projects` json,
	`preferences` json,
	`finances` json,
	`learning` json,
	`lastInteractionAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `twin_memory_id` PRIMARY KEY(`id`),
	CONSTRAINT `twin_memory_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_archetypes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`primary` enum('investor','creator','gamer','builder','speculator','learner','ambassador') NOT NULL DEFAULT 'learner',
	`secondary` varchar(30),
	`scores` json,
	`confidence` decimal(5,4) NOT NULL DEFAULT '0.5000',
	`computedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_archetypes_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_archetypes_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_behavior_signals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`signalType` varchar(60) NOT NULL,
	`value` decimal(10,4) NOT NULL DEFAULT '1',
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_behavior_signals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `custody_wallets_user_idx` ON `custody_wallets` (`user_id`);
--> statement-breakpoint
CREATE INDEX `on_chain_tx_user_idx` ON `on_chain_transactions` (`user_id`);
--> statement-breakpoint
CREATE INDEX `on_chain_tx_hash_idx` ON `on_chain_transactions` (`tx_hash`);
--> statement-breakpoint
CREATE INDEX `on_chain_tx_status_idx` ON `on_chain_transactions` (`status`);
