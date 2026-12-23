ALTER TABLE `dhgateProducts` ADD COLUMN `supplier_id` int NULL, ADD COLUMN `sku` varchar(100) NULL, ADD COLUMN `review_status` enum('draft','submitted','approved','rejected','archived') NOT NULL DEFAULT 'approved', ADD COLUMN `reviewed_by` int NULL, ADD COLUMN `reviewed_at` timestamp NULL, ADD COLUMN `review_reason` text NULL;
--> statement-breakpoint
CREATE INDEX `dhgateProducts_supplier_id_idx` ON `dhgateProducts` (`supplier_id`);
--> statement-breakpoint
CREATE INDEX `dhgateProducts_review_status_idx` ON `dhgateProducts` (`review_status`);
