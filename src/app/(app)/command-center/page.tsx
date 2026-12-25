import type { Metadata } from "next";
import { requireSessionPage } from "@/lib/session";
import {
  getCommandCenterData,
  journeyCompletion,
  nextSteps,
} from "@/lib/command-center";
import { CommandCenterView } from "@/components/command-center/command-center-view";

export const metadata: Metadata = {
  title: "Command Center | WEALTHOS",
  description:
    "See your business journey, what is saved at every stage and the next move worth making.",
};

export default async function CommandCenterPage() {
  const user = await requireSessionPage("/command-center");
  const data = await getCommandCenterData(user.id);

  return (
    <CommandCenterView
      data={{
        ...data,
        stages: data.stages.map((stage) => ({
          ...stage,
          latest: stage.latest
            ? { title: stage.latest.title, at: stage.latest.at.toISOString() }
            : null,
        })),
        published: {
          count: data.published.count,
          latest: data.published.latest
            ? {
                slug: data.published.latest.slug,
                title: data.published.latest.title,
                at: data.published.latest.at.toISOString(),
              }
            : null,
        },
        activity: data.activity.map((item) => ({
          ...item,
          at: item.at.toISOString(),
        })),
      }}
      completion={journeyCompletion(data.stages)}
      steps={nextSteps(data)}
    />
  );
}
