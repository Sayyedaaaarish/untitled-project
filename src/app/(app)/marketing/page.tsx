import type { Metadata } from "next";
import { MarketingStudio } from "./marketing-studio";

export const metadata: Metadata = {
  title: "Marketing Studio | WEALTHOS",
  description: "Generate social content, ads, video scripts and email campaigns.",
};

export default function MarketingPage() {
  return <MarketingStudio />;
}
