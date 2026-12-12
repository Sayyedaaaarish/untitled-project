import type { Metadata } from "next";
import { IdeaGenerator } from "./idea-generator";

export const metadata: Metadata = {
  title: "Idea Generator — WEALTHOS",
  description: "Generate a business idea built around your skills, budget and time.",
};

export default function IdeasPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">AI Business Idea Generator</h1>
        <p className="text-sm text-muted-foreground">
          Tell it what you can do and what you have. It returns one idea you can launch with
          real money — customers, pricing, competition and first steps.
        </p>
      </div>
      <IdeaGenerator />
    </div>
  );
}
