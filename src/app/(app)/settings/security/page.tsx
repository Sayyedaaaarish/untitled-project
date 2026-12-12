import type { Metadata } from "next";
import { SecuritySettings } from "./security-settings";

export const metadata: Metadata = {
  title: "Security — WEALTHOS",
  description: "Change your WEALTHOS password.",
};

export default function SecuritySettingsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Security</h1>
        <p className="text-sm text-muted-foreground">
          Changing your password signs out your other devices.
        </p>
      </div>
      <SecuritySettings />
    </div>
  );
}
