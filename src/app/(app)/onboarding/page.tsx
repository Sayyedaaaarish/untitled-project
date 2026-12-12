import type { Metadata } from "next";
import Link from "next/link";
import { requireUserPage } from "@/lib/session";
import { getOnboardingProfile } from "@/lib/onboarding";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Welcome — WEALTHOS",
  description: "Set up your WEALTHOS workspace in three steps.",
};

export default async function OnboardingPage() {
  const user = await requireUserPage();
  const profile = await getOnboardingProfile(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome{user.name ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground">
          Three quick questions so WEALTHOS can point you at the right tools from day one. You can
          change these answers later.
        </p>
      </div>

      {profile ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald/30 bg-emerald/10 px-4 py-3 text-sm text-emerald-100">
            Your workspace is set up. Pick up where you left off whenever you like.
          </div>
          <Button asChild className="rounded-lg">
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      ) : (
        <OnboardingWizard />
      )}
    </div>
  );
}
