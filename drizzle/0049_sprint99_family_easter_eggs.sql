SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'easter_egg_config' AND COLUMN_NAME = 'color_primary'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `easter_egg_config` ADD COLUMN `color_primary` varchar(16) NOT NULL DEFAULT ''#f59e0b''', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'easter_egg_config' AND COLUMN_NAME = 'color_secondary'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `easter_egg_config` ADD COLUMN `color_secondary` varchar(16) NOT NULL DEFAULT ''#38bdf8''', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'easter_egg_config' AND COLUMN_NAME = 'color_accent'
);
--> statement-breakpoint
SET @ddl := IF(@col_exists = 0, 'ALTER TABLE `easter_egg_config` ADD COLUMN `color_accent` varchar(16) NOT NULL DEFAULT ''#00ff9d''', 'SELECT 1');
--> statement-breakpoint
PREPARE stmt FROM @ddl;
--> statement-breakpoint
EXECUTE stmt;
--> statement-breakpoint
DEALLOCATE PREPARE stmt;
--> statement-breakpoint
UPDATE `easter_egg_config`
SET
  `title` = 'Built for My Kids — Always Proud of You',
  `dedication` = 'This little constellation is for Summer Skye, Alexis Isabella-Jane, and Luna Avigail. You are brave, curious, and already legendary. Keep shining, keep asking questions, and know that Dad is always proud of you.',
  `kids_names` = 'Summer Skye, Alexis Isabella-Jane & Luna Avigail',
  `custom_notes` = 'Three bright stars under one sky. Collect the 4444 Family Star badge.',
  `color_primary` = '#f59e0b',
  `color_secondary` = '#38bdf8',
  `color_accent` = '#00ff9d'
WHERE `egg_key` = 'kids'
  AND `dedication` = 'This little constellation is for my kids. You are brave, curious, and already legendary. Keep shining, keep asking questions, and know that I am always proud of you.';
--> statement-breakpoint
UPDATE `easter_egg_config`
SET
  `title` = 'For Kaylee Alexis — Gratitude, Growth & Good Memories',
  `dedication` = 'Kaylee Alexis, this keepsake honors a chapter we shared with gratitude. Thank you for the good memories, the growth, and the kindness. Wishing you peace, joy, and bright days ahead.',
  `kids_names` = 'Kaylee Alexis',
  `custom_notes` = 'A quiet aurora, a respectful thank-you, and an optional gift of good karma to charity.',
  `color_primary` = '#67e8f9',
  `color_secondary` = '#c4b5fd',
  `color_accent` = '#a5f3fc'
WHERE `egg_key` = 'kaylee'
  AND `title` = 'For Kaylee — Gratitude, Growth & Good Memories';
--> statement-breakpoint
INSERT INTO `easter_egg_config` (`egg_key`, `enabled`, `title`, `dedication`, `kids_names`, `custom_notes`, `badge_label`, `color_primary`, `color_secondary`, `color_accent`)
VALUES
  ('summer', true, 'For Summer Skye — Sunshine After Sunrise', 'Summer Skye, you are my sunshine and my sky. May your days feel warm, your questions stay curious, and your heart stay as bright as morning light. Dad loves you.', 'Summer Skye', 'Watch the sunrise turn into a wide blue sky.', 'Sunshine Sky', '#fbbf24', '#38bdf8', '#fff7ed'),
  ('alexis', true, 'For Alexis Isabella-Jane — A Garden of Stars', 'Alexis Isabella-Jane, you are a little star in a garden of wonder. Keep blooming, keep dreaming, and know that Dad is cheering for every kind and brave thing you do.', 'Alexis Isabella-Jane', 'Flowers bloom while stars twinkle your name.', 'Garden of Stars', '#f9a8d4', '#c4b5fd', '#fde68a'),
  ('luna', true, 'For Luna Avigail — Moonlight and a Soft Song', 'Luna Avigail, you are my moonbeam. When the night is quiet, remember Dad is proud of you, cheering for you, and sending you a gentle lullaby of love.', 'Luna Avigail', 'A glowing crescent, fireflies, and a lullaby chime.', 'Moonlit Lullaby', '#e0e7ff', '#818cf8', '#fef9c3')
ON DUPLICATE KEY UPDATE `egg_key` = `egg_key`;
