import type { Metadata } from "next";
import { Suspense } from "react";
import { BusinessBuilder } from "./business-builder";

export const metadata: Metadata = {
  title: "Business Builder | WEALTHOS",
  description: "Turn an idea into a plan, brand, pricing strategy and launch roadmap.",
};

export default function BuilderPage() {
  return (
    <Suspense fallback={null}>
      <BusinessBuilder />
    </Suspense>
  );
}
