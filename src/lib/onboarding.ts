import "server-only";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { onboardingProfiles, type OnboardingProfile } from "./schema";

/**
 * The onboarding answers for a user, or null when they have not started the
 * welcome flow yet.
 */
export async function getOnboardingProfile(userId: string): Promise<OnboardingProfile | null> {
  const [row] = await db
    .select()
    .from(onboardingProfiles)
    .where(eq(onboardingProfiles.userId, userId));
  return row ?? null;
}

export type OnboardingAnswers = {
  goal?: string | null;
  stage?: string | null;
  focus?: string | null;
  monthlyGoal?: number;
  founderName?: string | null;
  founderFocus?: string | null;
  completed?: boolean;
  skipped?: boolean;
  tourCompleted?: boolean;
};

/**
 * Writes the answers to the user's own row.
 *
 * Everything is scoped to the signed-in user id, so preferences can only ever
 * be read or written by the person they belong to.
 */
export async function saveOnboarding(
  userId: string,
  answers: OnboardingAnswers,
): Promise<OnboardingProfile> {
  const now = new Date();
  const values: Record<string, unknown> = {};
  if (answers.goal !== undefined) values.goal = answers.goal;
  if (answers.stage !== undefined) values.stage = answers.stage;
  if (answers.focus !== undefined) values.focus = answers.focus;
  if (answers.monthlyGoal !== undefined) values.monthlyGoal = answers.monthlyGoal;
  if (answers.founderName !== undefined) values.founderName = answers.founderName;
  if (answers.founderFocus !== undefined) values.founderFocus = answers.founderFocus;
  if (answers.completed) values.completedAt = now;
  if (answers.skipped) values.skippedAt = now;
  if (answers.tourCompleted) values.tourCompletedAt = now;

  const [existing] = await db
    .select({ userId: onboardingProfiles.userId })
    .from(onboardingProfiles)
    .where(eq(onboardingProfiles.userId, userId));

  if (existing) {
    await db
      .update(onboardingProfiles)
      .set(values)
      .where(eq(onboardingProfiles.userId, userId));
  } else {
    await db.insert(onboardingProfiles).values({ userId, ...values });
  }

  const [row] = await db
    .select()
    .from(onboardingProfiles)
    .where(eq(onboardingProfiles.userId, userId));
  return row;
}
