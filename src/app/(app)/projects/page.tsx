import type { Metadata } from "next";
import { ProjectsList } from "./projects-list";

export const metadata: Metadata = {
  title: "My Projects | WEALTHOS",
  description: "Every idea, plan, product and campaign you have saved.",
};

export default function ProjectsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">My Projects</h1>
        <p className="text-sm text-muted-foreground">
          Everything you saved from the studios, in one place.
        </p>
      </div>
      <ProjectsList />
    </div>
  );
}
