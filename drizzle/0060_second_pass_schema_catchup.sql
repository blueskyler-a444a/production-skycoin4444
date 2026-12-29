-- Production already applied 0040 and 0051 before the later casual-play and shop edits.
-- Those journal rows will not re-run, so this catch-up adds the missing column and repeats the idempotent deletes.
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'casual_play_profiles' AND COLUMN_NAME = 'demo_chips'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `casual_play_profiles` ADD COLUMN `demo_chips` int NOT NULL DEFAULT 80', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-BAG-BROWN';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-BROWN';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-BAG-PINK';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-PINK';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-BAG-UNDERARM';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-UNDERARM';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-BAG-COMMUTE';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-COMMUTE';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-BAG-BOSTON';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-BAG-BOSTON';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-PHONECAS-1105099053';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-PHONECAS-1105099053';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-TRAVEL-1036800839';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-TRAVEL-1036800839';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-TRAVEL-1139793635';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-TRAVEL-1139793635';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-SELFCARE-1133557342';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-SELFCARE-1133557342';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-SELFCARE-1124586836';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-SELFCARE-1124586836';
--> statement-breakpoint
DELETE FROM `shop_product_media` WHERE `sku`='DS-SELFCARE-1062179969';
--> statement-breakpoint
DELETE FROM `dropship_products` WHERE `sku`='DS-SELFCARE-1062179969';
