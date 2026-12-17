ALTER TABLE "onboarding_profiles" ALTER COLUMN "goal" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ALTER COLUMN "stage" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ALTER COLUMN "focus" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ADD COLUMN "founder_name" text;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ADD COLUMN "founder_focus" text;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ADD COLUMN "skipped_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "onboarding_profiles" ADD COLUMN "tour_completed_at" timestamp with time zone;