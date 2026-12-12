import type { Metadata } from "next";
import { WebsiteBuilder } from "./website-builder";

export const metadata: Metadata = {
  title: "Website Builder — WEALTHOS",
  description: "Generate and publish a landing page for your business.",
};

export default function WebsitesPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Website Builder</h1>
        <p className="text-sm text-muted-foreground">
          Generate a landing page for your offer, then publish it to a public address you can
          share with anyone.
        </p>
      </div>
      <WebsiteBuilder />
    </div>
  );
}
