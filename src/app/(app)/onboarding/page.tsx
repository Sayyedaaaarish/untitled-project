import type { Metadata } from "next";
import { requireUserPage } from "@/lib/session";
import { getOnboardingProfile } from "@/lib/onboarding";
import { OnboardingExperience } from "@/components/onboarding/onboarding-experience";

export const metadata: Metadata = {
  title: "Welcome | WEALTHOS",
  description: "Set up your WEALTHOS workspace in a few quick steps.",
};

export default async function OnboardingPage() {
  const user = await requireUserPage();
  const profile = await getOnboardingProfile(user.id);

  return (
    <div className="mx-auto max-w-4xl">
      <OnboardingExperience
        userName={user.name}
        initial={{
          goal: profile?.goal ?? null,
          stage: profile?.stage ?? null,
          focus: profile?.focus ?? null,
          founderName: profile?.founderName ?? null,
          founderFocus: profile?.founderFocus ?? null,
          monthlyGoal: profile?.monthlyGoal ?? null,
          completed: Boolean(profile?.goal),
          skipped: Boolean(profile?.skippedAt),
          tourCompleted: Boolean(profile?.tourCompletedAt),
        }}
      />
    </div>
  );
}
