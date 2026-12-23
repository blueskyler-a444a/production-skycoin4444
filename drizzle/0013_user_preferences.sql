CREATE TABLE IF NOT EXISTS `user_preferences` (
  `userId` int NOT NULL,
  `notifyTips` boolean NOT NULL DEFAULT true,
  `notifyActivity` boolean NOT NULL DEFAULT true,
  `notifyFollows` boolean NOT NULL DEFAULT true,
  `notifyMessages` boolean NOT NULL DEFAULT true,
  `notifySystem` boolean NOT NULL DEFAULT true,
  `privacyMode` boolean NOT NULL DEFAULT false,
  `showOnlineStatus` boolean NOT NULL DEFAULT true,
  `allowDMs` boolean NOT NULL DEFAULT true,
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `user_preferences_userId` PRIMARY KEY(`userId`)
);
--> statement-breakpoint
