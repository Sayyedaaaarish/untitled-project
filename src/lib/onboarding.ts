import "server-only";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { onboardingProfiles, type OnboardingProfile } from "./schema";

/**
 * The onboarding answers for a user, or null when they have not finished the
 * welcome steps.
 */
export async function getOnboardingProfile(userId: string): Promise<OnboardingProfile | null> {
  const [row] = await db
    .select()
    .from(onboardingProfiles)
    .where(eq(onboardingProfiles.userId, userId));
  return row ?? null;
}
