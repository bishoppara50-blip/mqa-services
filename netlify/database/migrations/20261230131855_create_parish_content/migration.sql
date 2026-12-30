CREATE TABLE "announcements" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"description" text NOT NULL,
	"image_url" text,
	"category" text NOT NULL,
	"priority" text DEFAULT 'NORMAL' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"publish_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_administrators" (
	"user_id" text PRIMARY KEY
);
--> statement-breakpoint
CREATE TABLE "content_imports" (
	"name" text PRIMARY KEY
);
--> statement-breakpoint
CREATE TABLE "mass_schedules" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"date" timestamp with time zone,
	"days" smallint[],
	"end_date" timestamp with time zone,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"category" text NOT NULL,
	"language" text DEFAULT 'English' NOT NULL,
	"description" text,
	"notes" text,
	"published" boolean DEFAULT false NOT NULL,
	"location_id" text,
	"priest_id" text,
	"recurrence" text,
	"created_by_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "mass_schedules_date_idx" ON "mass_schedules" ("published","date");--> statement-breakpoint
CREATE INDEX "mass_schedules_priest_date_idx" ON "mass_schedules" ("priest_id","date");