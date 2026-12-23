-- Preserve the exact pre-removal post state for future appeals.
CREATE TABLE `moderation_snapshots` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reportId` int NOT NULL,
  `postId` int NOT NULL,
  `authorId` int NOT NULL,
  `content` text NULL,
  `mediaUrl` text NULL,
  `thumbnailUrl` text NULL,
  `visibility` enum('public','followers','private','community') NOT NULL,
  `capturedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `moderation_snapshots_report_unique` (`reportId`),
  KEY `moderation_snapshots_author_idx` (`authorId`)
);
--> statement-breakpoint
CREATE TABLE `moderation_appeals` (
  `id` int NOT NULL AUTO_INCREMENT,
  `reportId` int NOT NULL,
  `postId` int NOT NULL,
  `appellantId` int NOT NULL,
  `reason` text NOT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reviewedBy` int NULL,
  `reviewerNotes` text NULL,
  `reviewedAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `moderation_appeals_report_unique` (`reportId`),
  KEY `moderation_appeals_status_idx` (`status`)
);
