import type { Metadata } from "next";
import { Suspense } from "react";
import { BusinessBuilder } from "./business-builder";

export const metadata: Metadata = {
  title: "Business Builder — WEALTHOS",
  description: "Turn an idea into a plan, brand, pricing strategy and launch roadmap.",
};

export default function BuilderPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">AI Business Builder</h1>
        <p className="text-sm text-muted-foreground">
          One idea in, a full operating plan out — brand, pricing tiers and a launch roadmap
          you can follow week by week.
        </p>
      </div>
      <Suspense fallback={null}>
        <BusinessBuilder />
      </Suspense>
    </div>
  );
}
