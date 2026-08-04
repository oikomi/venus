CREATE TABLE "account" (
	"access_token" text,
	"access_token_expires_at" timestamp,
	"account_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"id" text PRIMARY KEY NOT NULL,
	"id_token" text,
	"password" text,
	"provider_id" text NOT NULL,
	"refresh_token" text,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"updated_at" timestamp NOT NULL,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"id" text PRIMARY KEY NOT NULL,
	"ip_address" text,
	"token" text NOT NULL,
	"updated_at" timestamp NOT NULL,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"id" text PRIMARY KEY NOT NULL,
	"image" text,
	"name" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "repository_snapshot" (
	"analysis" jsonb NOT NULL,
	"avatar_url" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"category" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"daily_growth" integer DEFAULT 0 NOT NULL,
	"description" text,
	"forks" integer DEFAULT 0 NOT NULL,
	"full_name" text NOT NULL,
	"github_id" bigint NOT NULL,
	"growth_mode" text NOT NULL,
	"growth_percent" real DEFAULT 0 NOT NULL,
	"homepage" text,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"is_new_entry" boolean DEFAULT false NOT NULL,
	"license" text,
	"name" text NOT NULL,
	"observed_hours" real,
	"open_issues" integer DEFAULT 0 NOT NULL,
	"owner" text NOT NULL,
	"previous_stars" integer,
	"primary_language" text,
	"pushed_at" timestamp with time zone NOT NULL,
	"rank" integer,
	"ranking_score" real DEFAULT 0 NOT NULL,
	"run_id" uuid NOT NULL,
	"stars" integer DEFAULT 0 NOT NULL,
	"topics" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trend_run" (
	"candidate_count" integer DEFAULT 0 NOT NULL,
	"category_breakdown" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"completed_at" timestamp with time zone,
	"error_message" text,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"measured_count" integer DEFAULT 0 NOT NULL,
	"report_date" date NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"top_language" text,
	"total_star_growth" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "trend_run_report_date_unique" UNIQUE("report_date")
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repository_snapshot" ADD CONSTRAINT "repository_snapshot_run_id_trend_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."trend_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "repository_snapshot_run_rank_idx" ON "repository_snapshot" USING btree ("run_id","rank");--> statement-breakpoint
CREATE INDEX "repository_snapshot_github_captured_idx" ON "repository_snapshot" USING btree ("github_id","captured_at");--> statement-breakpoint
CREATE INDEX "repository_snapshot_name_captured_idx" ON "repository_snapshot" USING btree ("full_name","captured_at");--> statement-breakpoint
CREATE INDEX "trend_run_status_date_idx" ON "trend_run" USING btree ("status","report_date");