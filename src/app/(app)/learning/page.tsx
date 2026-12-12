import type { Metadata } from "next";
import { LearningCenter } from "./learning-center";

export const metadata: Metadata = {
  title: "Learning Center — WEALTHOS",
  description: "Practical lessons on entrepreneurship, sales, marketing, finance and operations.",
};

export default function LearningPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Business Learning Center</h1>
        <p className="text-sm text-muted-foreground">
          Short, practical lessons you can act on the same day. Read them in order or take
          the one you need now.
        </p>
      </div>
      <LearningCenter />
    </div>
  );
}
