-- Add durable retry protection for authenticated Sky School quiz submissions.
-- NULL keeps historical and legacy-client attempts compatible.
ALTER TABLE `sky_school_quiz_attempts`
  ADD COLUMN `client_request_id` varchar(64) NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX `sky_school_quiz_attempts_request_uidx`
  ON `sky_school_quiz_attempts` (`user_id`, `quiz_id`, `client_request_id`);
