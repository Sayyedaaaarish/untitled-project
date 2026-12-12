import type { Metadata } from "next";
import { AccountProfile } from "./account-profile";

export const metadata: Metadata = {
  title: "Profile — WEALTHOS",
  description: "Update your WEALTHOS profile.",
};

export default function AccountSettingsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">
          The name shown on your account and in the account menu.
        </p>
      </div>
      <AccountProfile />
    </div>
  );
}
