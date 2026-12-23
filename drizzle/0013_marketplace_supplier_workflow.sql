CREATE TABLE IF NOT EXISTS `marketplace_suppliers` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `business_name` varchar(160) NOT NULL,
  `contact_name` varchar(120) NOT NULL,
  `contact_email` varchar(320) NOT NULL,
  `website` varchar(500),
  `country` varchar(80) NOT NULL,
  `business_registration_reference` varchar(120),
  `fulfillment_regions` json NOT NULL,
  `status` enum('pending','verified','rejected','suspended') NOT NULL DEFAULT 'pending',
  `review_reason` text,
  `reviewed_by` int,
  `reviewed_at` timestamp,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `marketplace_suppliers_id` PRIMARY KEY(`id`),
  CONSTRAINT `marketplace_suppliers_user_id_unique` UNIQUE(`user_id`),
  INDEX `marketplace_suppliers_status_idx` (`status`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `marketplace_supplier_audit_events` (
  `id` int AUTO_INCREMENT NOT NULL,
  `supplier_id` int NOT NULL,
  `actor_user_id` int NOT NULL,
  `action` varchar(40) NOT NULL,
  `previous_status` varchar(20),
  `next_status` varchar(20),
  `reason` text,
  `metadata` json,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `marketplace_supplier_audit_events_id` PRIMARY KEY(`id`),
  INDEX `marketplace_supplier_audit_supplier_idx` (`supplier_id`),
  INDEX `marketplace_supplier_audit_actor_idx` (`actor_user_id`),
  INDEX `marketplace_supplier_audit_created_idx` (`created_at`)
);
