import type { Metadata } from "next";
import { LearningCenter } from "./learning-center";

export const metadata: Metadata = {
  title: "Learning Center | WEALTHOS",
  description: "Practical lessons on entrepreneurship, sales, marketing, finance and operations.",
};

export default function LearningPage() {
  return <LearningCenter />;
}
