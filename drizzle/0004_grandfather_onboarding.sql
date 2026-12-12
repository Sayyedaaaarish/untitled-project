-- Existing beta accounts keep their workspace: mark them as already onboarded
-- so they are not pushed back through the welcome flow.
INSERT INTO "onboarding_profiles" ("user_id", "goal", "stage", "focus", "monthly_goal", "completed_at")
SELECT "id", 'grow', 'early', 'ideas', 0, "created_at"
FROM "user"
ON CONFLICT ("user_id") DO NOTHING;
