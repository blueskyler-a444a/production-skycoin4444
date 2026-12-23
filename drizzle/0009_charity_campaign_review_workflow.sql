ALTER TABLE `charity_campaigns`
  ADD COLUMN `reviewStatus` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  ADD COLUMN `organizationName` varchar(200) NULL,
  ADD COLUMN `organizationCountry` varchar(100) NULL,
  ADD COLUMN `organizationRegistrationNumber` varchar(120) NULL,
  ADD COLUMN `organizationWebsite` varchar(500) NULL,
  ADD COLUMN `evidenceUrl` varchar(1000) NULL,
  ADD COLUMN `reviewedBy` int NULL,
  ADD COLUMN `reviewedAt` timestamp NULL,
  ADD COLUMN `reviewNotes` text NULL;
--> statement-breakpoint
CREATE TABLE `charity_campaign_reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `campaignId` int NOT NULL,
  `reviewerId` int NOT NULL,
  `decision` enum('approved','rejected') NOT NULL,
  `notes` text NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `charity_campaign_reviews_campaign_idx` (`campaignId`)
);
--> statement-breakpoint
-- Preserve campaigns already marked verified before this workflow; all other
-- existing records remain pending and cannot appear in the public campaign list.
UPDATE `charity_campaigns` SET `reviewStatus` = 'approved' WHERE `isVerified` = true;
