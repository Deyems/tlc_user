CREATE TABLE `registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`created_at` integer NOT NULL,
	`title` text,
	`full_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`gender` text NOT NULL,
	`age_bracket` text NOT NULL,
	`born_again` text NOT NULL,
	`born_again_when` text,
	`profession` text,
	`will_participate` integer DEFAULT false NOT NULL,
	`vehicle_available` integer DEFAULT false NOT NULL,
	`counsellor` integer DEFAULT false NOT NULL,
	`follow_up` integer DEFAULT false NOT NULL,
	`more_info_tkp` integer DEFAULT false NOT NULL,
	`financial_support` integer DEFAULT false NOT NULL,
	`support_currency` text,
	`support_amount` real,
	`package` text NOT NULL,
	`center` text NOT NULL,
	`center_other` text,
	`city` text NOT NULL,
	`state_region` text NOT NULL,
	`country` text NOT NULL,
	`contact_address` text NOT NULL,
	`church` text NOT NULL,
	`additional_info` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `registrations_reference_unique` ON `registrations` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `registrations_email_unique` ON `registrations` (`email`);--> statement-breakpoint
CREATE INDEX `registrations_created_at_idx` ON `registrations` (`created_at`);--> statement-breakpoint
CREATE INDEX `registrations_center_idx` ON `registrations` (`center`);--> statement-breakpoint
CREATE INDEX `registrations_country_idx` ON `registrations` (`country`);