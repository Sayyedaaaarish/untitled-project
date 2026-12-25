import type { Metadata } from "next";
import { IdeaGenerator } from "./idea-generator";

export const metadata: Metadata = {
  title: "Idea Generator | WEALTHOS",
  description: "Generate a business idea built around your skills, budget and time.",
};

export default function IdeasPage() {
  return <IdeaGenerator />;
}
