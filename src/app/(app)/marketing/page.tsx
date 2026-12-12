import type { Metadata } from "next";
import { MarketingStudio } from "./marketing-studio";

export const metadata: Metadata = {
  title: "Marketing Studio — WEALTHOS",
  description: "Generate social content, ads, video scripts and email campaigns.",
};

export default function MarketingPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Marketing Studio</h1>
        <p className="text-sm text-muted-foreground">
          A full launch campaign: channel plan, social captions, ad copy, a video script and
          an email sequence.
        </p>
      </div>
      <MarketingStudio />
    </div>
  );
}
