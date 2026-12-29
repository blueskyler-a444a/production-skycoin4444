CREATE TABLE IF NOT EXISTS `uploaded_objects` (
  `object_key` varchar(512) NOT NULL,
  `content_type` varchar(128) NOT NULL,
  `byte_size` int NOT NULL,
  `bytes` longblob NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`object_key`)
);
