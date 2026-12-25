import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { AccountProfile } from "./account-profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUserPage } from "@/lib/session";
import { getOnboardingProfile } from "@/lib/onboarding";

export const metadata: Metadata = {
  title: "Profile | WEALTHOS",
  description: "Update your WEALTHOS profile.",
};

export default async function AccountSettingsPage() {
  const user = await requireUserPage();
  const profile = await getOnboardingProfile(user.id);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">
          The name shown on your account and in the account menu.
        </p>
      </div>
      <AccountProfile />

      <Card className="surface">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
            Workspace setup
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {profile?.goal
              ? `Your workspace was set up around “${profile.founderName ?? "your venture"}”. Replay the walkthrough or change any answer.`
              : "You have not finished the welcome flow yet. It takes about a minute, and you can skip any part of it."}
          </p>
          <Button asChild variant="outline" className="rounded-lg">
            <Link href="/onboarding">
              {profile?.goal ? "Replay onboarding" : "Open the welcome flow"}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
