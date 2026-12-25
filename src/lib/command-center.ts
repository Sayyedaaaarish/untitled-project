import "server-only";

import { and, desc, eq } from "drizzle-orm";
import { db } from "./db";
import {
  assistantThreads,
  lessonProgress,
  monthlyTargets,
  projects,
  publishedSites,
  transactions,
} from "./schema";
import { LESSONS } from "./lessons";
import { getOnboardingProfile } from "./onboarding";

export type JourneyKey = "idea" | "plan" | "product" | "website" | "marketing";

export type JourneyStage = {
  key: JourneyKey;
  label: string;
  tool: string;
  href: string;
  /** One line describing what this stage produces. */
  output: string;
};

/**
 * The five stages a WEALTHOS business moves through, in the order the tools
 * feed each other.
 */
export const JOURNEY: JourneyStage[] = [
  {
    key: "idea",
    label: "Ideas",
    tool: "Idea Generator",
    href: "/ideas",
    output: "A business you can launch",
  },
  {
    key: "plan",
    label: "Business Plan",
    tool: "Business Builder",
    href: "/builder",
    output: "Model, pricing and a 14-day launch",
  },
  {
    key: "product",
    label: "Digital Product",
    tool: "Product Studio",
    href: "/products",
    output: "Something you can sell",
  },
  {
    key: "website",
    label: "Website",
    tool: "Website Builder",
    href: "/websites",
    output: "A live page that sells it",
  },
  {
    key: "marketing",
    label: "Marketing",
    tool: "Marketing Studio",
    href: "/marketing",
    output: "A campaign that brings buyers",
  },
];

export type StageProgress = {
  key: JourneyKey;
  label: string;
  tool: string;
  href: string;
  output: string;
  /** How many artefacts the user has actually saved at this stage. */
  count: number;
  /** The most recent saved artefact, when there is one. */
  latest: { title: string; at: Date } | null;
};

export type ActivityItem = {
  id: string;
  kind: "project" | "money" | "site" | "lesson" | "assistant";
  title: string;
  detail: string;
  at: Date;
  href: string;
};

export type CommandCenterData = {
  profile: {
    goal: string | null;
    stage: string | null;
    focus: string | null;
    founderName: string | null;
    founderFocus: string | null;
  } | null;
  stages: StageProgress[];
  money: {
    revenue: number;
    expenses: number;
    profit: number;
    entries: number;
    hasTarget: boolean;
  };
  learning: { completed: number; total: number };
  published: { count: number; latest: { slug: string; title: string; at: Date } | null };
  assistant: { conversations: number };
  activity: ActivityItem[];
  totals: { projects: number; sites: number; lessons: number; entries: number };
};

const LESSON_TITLES = new Map(LESSONS.map((lesson) => [lesson.slug, lesson.title]));

/**
 * Reads everything the command center shows, from the signed-in user's own
 * rows only. Nothing is invented: a stage is "active" because the user saved
 * something at that stage, and every number is a stored record.
 */
export async function getCommandCenterData(userId: string): Promise<CommandCenterData> {
  const [profile, savedProjects, ledger, progress, sites, threads, targets] =
    await Promise.all([
      getOnboardingProfile(userId),
      db
        .select()
        .from(projects)
        .where(eq(projects.userId, userId))
        .orderBy(desc(projects.updatedAt)),
      db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, userId))
        .orderBy(desc(transactions.occurredOn)),
      db
        .select()
        .from(lessonProgress)
        .where(eq(lessonProgress.userId, userId))
        .orderBy(desc(lessonProgress.updatedAt)),
      db
        .select()
        .from(publishedSites)
        .where(eq(publishedSites.userId, userId))
        .orderBy(desc(publishedSites.createdAt)),
      db
        .select()
        .from(assistantThreads)
        .where(eq(assistantThreads.userId, userId))
        .orderBy(desc(assistantThreads.updatedAt)),
      db
        .select()
        .from(monthlyTargets)
        .where(eq(monthlyTargets.userId, userId))
        .orderBy(desc(monthlyTargets.month))
        .limit(1),
    ]);

  const stages: StageProgress[] = JOURNEY.map((stage) => {
    const matching = savedProjects.filter((project) => project.kind === stage.key);
    const latest = matching[0];
    return {
      ...stage,
      count: matching.length,
      latest: latest ? { title: latest.title, at: latest.updatedAt } : null,
    };
  });

  let revenue = 0;
  let expenses = 0;
  for (const entry of ledger) {
    if (entry.type === "revenue") revenue += entry.amount;
    else expenses += entry.amount;
  }

  const completedLessons = progress.filter((row) => row.completed).length;

  const activity: ActivityItem[] = [];

  for (const project of savedProjects) {
    const stage = JOURNEY.find((item) => item.key === project.kind);
    activity.push({
      id: `project-${project.id}`,
      kind: "project",
      title: project.title,
      detail: `Saved to ${stage?.label ?? "My Projects"}`,
      at: project.updatedAt,
      href: "/projects",
    });
  }

  for (const entry of ledger) {
    activity.push({
      id: `money-${entry.id}`,
      kind: "money",
      title: `${entry.type === "revenue" ? "Revenue" : "Expense"} · ${entry.category}`,
      detail: entry.note ?? "Recorded in the ledger",
      at: entry.occurredOn,
      href: "/dashboard",
    });
  }

  for (const site of sites) {
    activity.push({
      id: `site-${site.id}`,
      kind: "site",
      title: site.title,
      detail: `Published at /s/${site.slug}`,
      at: site.createdAt,
      href: "/websites",
    });
  }

  for (const lesson of progress) {
    activity.push({
      id: `lesson-${lesson.id}`,
      kind: "lesson",
      title: LESSON_TITLES.get(lesson.lessonSlug) ?? lesson.lessonSlug,
      detail: lesson.completed ? "Lesson completed" : "Lesson started",
      at: lesson.updatedAt,
      href: "/learning",
    });
  }

  for (const thread of threads) {
    activity.push({
      id: `assistant-${thread.id}`,
      kind: "assistant",
      title: thread.title,
      detail: "Conversation with the AI Operator",
      at: thread.updatedAt,
      href: "/assistant",
    });
  }

  activity.sort((a, b) => b.at.getTime() - a.at.getTime());

  return {
    profile: profile
      ? {
          goal: profile.goal,
          stage: profile.stage,
          focus: profile.focus,
          founderName: profile.founderName,
          founderFocus: profile.founderFocus,
        }
      : null,
    stages,
    money: {
      revenue,
      expenses,
      profit: revenue - expenses,
      entries: ledger.length,
      hasTarget: (targets[0]?.revenueTarget ?? 0) > 0,
    },
    learning: { completed: completedLessons, total: LESSONS.length },
    published: {
      count: sites.length,
      latest: sites[0]
        ? { slug: sites[0].slug, title: sites[0].title, at: sites[0].createdAt }
        : null,
    },
    assistant: { conversations: threads.length },
    activity: activity.slice(0, 12),
    totals: {
      projects: savedProjects.length,
      sites: sites.length,
      lessons: completedLessons,
      entries: ledger.length,
    },
  };
}

export type NextStep = {
  title: string;
  detail: string;
  href: string;
  cta: string;
};

/**
 * Works out the single most useful next move from what is actually saved.
 *
 * The rules look only at real records, so the advice is always a statement
 * about the user's own work rather than a guess.
 */
export function nextSteps(data: CommandCenterData): NextStep[] {
  const steps: NextStep[] = [];
  const byKey = new Map(data.stages.map((stage) => [stage.key, stage]));

  const firstEmpty = data.stages.find((stage) => stage.count === 0);
  if (firstEmpty) {
    steps.push({
      title: `Create your first ${firstEmpty.label.toLowerCase()}`,
      detail: `Nothing is saved here yet. ${firstEmpty.output}.`,
      href: firstEmpty.href,
      cta: `Open ${firstEmpty.tool}`,
    });
  }

  const idea = byKey.get("idea");
  const plan = byKey.get("plan");
  if (idea && idea.count > 0 && plan && plan.count === 0) {
    steps.push({
      title: `Turn "${idea.latest?.title}" into a business plan`,
      detail: "You have an idea saved. A plan adds the model, the pricing and the first fourteen days.",
      href: "/builder",
      cta: "Open Business Builder",
    });
  }

  const product = byKey.get("product");
  if (plan && plan.count > 0 && product && product.count === 0) {
    steps.push({
      title: "Shape it into something you can sell",
      detail: "A product gives your plan something customers can actually buy.",
      href: "/products",
      cta: "Open Product Studio",
    });
  }

  const website = byKey.get("website");
  if (product && product.count > 0 && website && website.count === 0) {
    steps.push({
      title: "Publish a page for it",
      detail: "One live page turns your offer into a link you can send to people.",
      href: "/websites",
      cta: "Open Website Builder",
    });
  }

  const marketing = byKey.get("marketing");
  if (website && website.count > 0 && marketing && marketing.count === 0) {
    steps.push({
      title: "Plan how people will find it",
      detail: "A campaign gives your page an audience.",
      href: "/marketing",
      cta: "Open Marketing Studio",
    });
  }

  if (data.money.entries === 0) {
    steps.push({
      title: "Record your first real number",
      detail: "The dashboard only ever shows what you enter. One revenue or expense line starts the picture.",
      href: "/dashboard",
      cta: "Open the dashboard",
    });
  } else if (!data.money.hasTarget) {
    steps.push({
      title: "Set a monthly target",
      detail: "Your ledger is being tracked. A target is what progress is measured against.",
      href: "/dashboard",
      cta: "Set a target",
    });
  }

  if (data.learning.completed < data.learning.total) {
    steps.push({
      title: "Finish a lesson",
      detail: `${data.learning.completed} of ${data.learning.total} lessons completed. Each one ends with an action you can do today.`,
      href: "/learning",
      cta: "Open Learning Center",
    });
  }

  if (steps.length === 0) {
    steps.push({
      title: "Keep the momentum",
      detail:
        "Ideas, plan, product, page and campaign are all saved, and your numbers are recorded. Review them and decide what to improve next.",
      href: "/dashboard",
      cta: "Review the numbers",
    });
  }

  return steps.slice(0, 4);
}

/** The stages the user has actually reached, as a fraction of the journey. */
export function journeyCompletion(stages: StageProgress[]): number {
  if (stages.length === 0) return 0;
  const reached = stages.filter((stage) => stage.count > 0).length;
  return Math.round((reached / stages.length) * 100);
}

/** A short, factual summary used to brief the AI Operator. */
export function describeBusiness(data: CommandCenterData): string {
  const lines = [
    "Saved business information (facts only, nothing invented):",
    ...data.stages.map(
      (stage) =>
        `- ${stage.label}: ${stage.count} saved${stage.latest ? ` (latest: "${stage.latest.title}")` : ""}`,
    ),
    `- Published pages: ${data.published.count}`,
    `- Ledger entries: ${data.money.entries} (revenue ${Math.round(data.money.revenue / 100)}, expenses ${Math.round(data.money.expenses / 100)} in INR paise as stored)`,
    `- Lessons completed: ${data.learning.completed} of ${data.learning.total}`,
    `- Assistant conversations: ${data.assistant.conversations}`,
  ];
  if (data.profile) {
    if (data.profile.founderName) lines.push(`- Founder name: ${data.profile.founderName}`);
    if (data.profile.goal) lines.push(`- Goal: ${data.profile.goal}`);
    if (data.profile.stage) lines.push(`- Stage: ${data.profile.stage}`);
    if (data.profile.founderFocus) lines.push(`- Focus: ${data.profile.founderFocus}`);
  }
  return lines.join("\n");
}

/** Finds the newest project of a kind for a user, used by the suggestion flow. */
export async function latestProject(userId: string, kind: JourneyKey) {
  const rows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.userId, userId), eq(projects.kind, kind)))
    .orderBy(desc(projects.updatedAt))
    .limit(1);
  return rows[0] ?? null;
}
