ALTER TABLE `registrations` ADD `consented_at` integer;--> statement-breakpoint
ALTER TABLE `registrations` ADD `privacy_notice_version` text;--> statement-breakpoint
ALTER TABLE `registrations` ADD `is_minor` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `registrations` ADD `guardian_name` text;--> statement-breakpoint
ALTER TABLE `registrations` ADD `guardian_phone` text;--> statement-breakpoint
ALTER TABLE `registrations` ADD `guardian_consented_at` integer;--> statement-breakpoint
-- Registrations from before this change: anyone who chose "Below 16" is under 18 (no guardian agreement recorded yet).
UPDATE `registrations` SET `is_minor` = 1 WHERE `age_bracket` = 'Below 16';
