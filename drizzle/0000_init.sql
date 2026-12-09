CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"title" text,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"gender" text NOT NULL,
	"age_bracket" text NOT NULL,
	"born_again" text NOT NULL,
	"born_again_when" text,
	"profession" text,
	"will_participate" boolean DEFAULT false NOT NULL,
	"vehicle_available" boolean DEFAULT false NOT NULL,
	"counsellor" boolean DEFAULT false NOT NULL,
	"follow_up" boolean DEFAULT false NOT NULL,
	"more_info_tkp" boolean DEFAULT false NOT NULL,
	"financial_support" boolean DEFAULT false NOT NULL,
	"support_currency" text,
	"support_amount" numeric(14, 2),
	"package" text NOT NULL,
	"center" text NOT NULL,
	"center_other" text,
	"city" text NOT NULL,
	"state_region" text NOT NULL,
	"country" text NOT NULL,
	"contact_address" text NOT NULL,
	"church" text NOT NULL,
	"additional_info" text,
	CONSTRAINT "registrations_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE INDEX "rate_limits_window_idx" ON "rate_limits" USING btree ("window_start");--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_email_lower_unique" ON "registrations" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "registrations_created_at_idx" ON "registrations" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "registrations_center_idx" ON "registrations" USING btree ("center");--> statement-breakpoint
CREATE INDEX "registrations_country_idx" ON "registrations" USING btree ("country");