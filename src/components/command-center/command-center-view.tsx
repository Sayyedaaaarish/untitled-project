"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  Check,
  Circle,
  FileText,
  Globe,
  GraduationCap,
  LayoutTemplate,
  Megaphone,
  Orbit,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressPanel } from "@/components/workspace/progress-panel";
import { formatInr } from "@/lib/format";
import { useAiTask } from "@/lib/use-ai-task";
import { cn } from "@/lib/utils";

export type CommandCenterStage = {
  key: string;
  label: string;
  tool: string;
  href: string;
  output: string;
  count: number;
  latest: { title: string; at: string } | null;
};

export type CommandCenterActivity = {
  id: string;
  kind: "project" | "money" | "site" | "lesson" | "assistant";
  title: string;
  detail: string;
  at: string;
  href: string;
};

export type CommandCenterDataView = {
  profile: {
    goal: string | null;
    stage: string | null;
    focus: string | null;
    founderName: string | null;
    founderFocus: string | null;
  } | null;
  stages: CommandCenterStage[];
  money: {
    revenue: number;
    expenses: number;
    profit: number;
    entries: number;
    hasTarget: boolean;
  };
  learning: { completed: number; total: number };
  published: { count: number; latest: { slug: string; title: string; at: string } | null };
  assistant: { conversations: number };
  activity: CommandCenterActivity[];
  totals: { projects: number; sites: number; lessons: number; entries: number };
};

export type CommandCenterStep = {
  title: string;
  detail: string;
  href: string;
  cta: string;
};

const TOOLS: { href: string; label: string; icon: LucideIcon; blurb: string }[] = [
  { href: "/ideas", label: "Idea Generator", icon: Sparkles, blurb: "Find a business you can launch" },
  { href: "/builder", label: "Business Builder", icon: FileText, blurb: "Model, pricing and launch plan" },
  { href: "/products", label: "Product Studio", icon: LayoutTemplate, blurb: "Something customers can buy" },
  { href: "/websites", label: "Website Builder", icon: Globe, blurb: "A live page that sells it" },
  { href: "/marketing", label: "Marketing Studio", icon: Megaphone, blurb: "A campaign that brings buyers" },
  { href: "/dashboard", label: "Dashboard", icon: TrendingUp, blurb: "Your real money and targets" },
  { href: "/learning", label: "Learning Center", icon: GraduationCap, blurb: "Lessons that end in action" },
  { href: "/assistant", label: "AI Operator", icon: BrainCircuit, blurb: "Ask about pricing, launch and money" },
];

const KIND_ICON: Record<CommandCenterActivity["kind"], LucideIcon> = {
  project: Sparkles,
  money: TrendingUp,
  site: Globe,
  lesson: GraduationCap,
  assistant: BrainCircuit,
};

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(then).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/**
 * The Command Center: the whole business journey, drawn from the user's own
 * saved records.
 *
 * Every number here is a stored row. A stage is lit because the user saved
 * something at that stage, and nothing on this screen claims progress that the
 * database does not contain.
 */
export function CommandCenterView({
  data,
  completion,
  steps,
}: {
  data: CommandCenterDataView;
  completion: number;
  steps: CommandCenterStep[];
}) {
  const reduceMotion = useReducedMotion();
  const [activeStage, setActiveStage] = useState<string | null>(null);
  const task = useAiTask<{ suggestions: string }>();

  const reached = data.stages.filter((stage) => stage.count > 0).length;
  const firstName = data.profile?.founderName?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Welcome back, ${firstName}.` : "Welcome back.";
  const progressFraction = data.stages.length
    ? reached / data.stages.length
    : 0;

  async function askOperator() {
    await task.run("/api/command-center/suggestions", {});
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="cc-hero panel-glow relative overflow-hidden rounded-2xl border p-6 sm:p-8"
      >
        <div className="cc-hero-grid" aria-hidden />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="ws-kicker">WEALTHOS Command Center</p>
            <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Your business, on one map
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {greeting} This is where your business stands today, stage by stage, using
              only what you have actually saved.
            </p>
            {data.profile?.goal ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-ice/25 bg-ice/50 px-3 py-1.5 text-xs text-ice-900">
                <Orbit className="h-3.5 w-3.5" aria-hidden />
                Your goal: {data.profile.goal}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-5">
            <div
              className="cc-ring"
              role="progressbar"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Journey completion"
              style={{ ["--cc-fill" as string]: `${completion * 3.6}deg` }}
            >
              <span className="cc-ring-inner">
                <span className="font-display text-3xl font-semibold tabular-nums">
                  {completion}%
                </span>
                <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  journey
                </span>
              </span>
            </div>
            <div className="text-sm">
              <p className="font-medium">
                {reached} of {data.stages.length} stages started
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
                {reached === 0
                  ? "Nothing is saved yet. The first stage is a good place to start."
                  : "Each stage lights up when you save work there."}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Journey map */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="surface relative overflow-hidden rounded-2xl border p-5 sm:p-7"
        aria-label="Business journey"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight">
              The journey
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Five stages, in the order the tools feed each other.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-ice-500" aria-hidden />
              Started
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-border" aria-hidden />
              Not started
            </span>
          </div>
        </div>

        {/* Desktop: the connected track */}
        <div className="mt-8 hidden md:block">
          <div className="relative h-14" aria-hidden>
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 1000 100"
              preserveAspectRatio="none"
            >
              <path
                d="M 100 50 H 900"
                fill="none"
                stroke="rgb(227 234 242)"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M 100 50 H 900"
                fill="none"
                stroke="rgb(128 191 255)"
                strokeWidth={2}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                strokeDasharray="1000"
                strokeDashoffset={1000 - 1000 * progressFraction}
                className="cc-path"
              />
            </svg>
            {data.stages.map((stage, index) => {
              const started = stage.count > 0;
              const left = 10 + index * 20;
              return (
                <span
                  key={stage.key}
                  className={cn(
                    "cc-node absolute top-1/2 -translate-x-1/2 -translate-y-1/2",
                    started && "cc-node-live",
                  )}
                  style={{ left: `${left}%` }}
                >
                  {started ? (
                    <Check className="h-3 w-3" aria-hidden />
                  ) : (
                    <Circle className="h-3 w-3" aria-hidden />
                  )}
                </span>
              );
            })}
          </div>

          <ol className="grid grid-cols-5 gap-3">
            {data.stages.map((stage, index) => {
              const started = stage.count > 0;
              const open = activeStage === stage.key;
              return (
                <li key={stage.key}>
                  <Link
                    href={stage.href}
                    onMouseEnter={() => setActiveStage(stage.key)}
                    onMouseLeave={() => setActiveStage(null)}
                    onFocus={() => setActiveStage(stage.key)}
                    onBlur={() => setActiveStage(null)}
                    aria-current={open ? "true" : undefined}
                    className={cn(
                      "cc-stage group block rounded-xl border p-4 transition-all duration-300",
                      started
                        ? "border-ice/40 bg-ice-50/70 hover:border-ice/60"
                        : "border-border bg-card/60 hover:border-ice/40",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "font-mono text-[11px] uppercase tracking-[0.14em]",
                          started ? "text-ice-700" : "text-muted-foreground",
                        )}
                      >
                        Stage {index + 1}
                      </span>
                      {started ? (
                        <Badge className="border-ice/40 bg-ice/15 text-ice-800">
                          {stage.count} saved
                        </Badge>
                      ) : (
                        <Badge variant="outline">Empty</Badge>
                      )}
                    </span>
                    <span className="font-display mt-2 block text-base font-semibold text-foreground">
                      {stage.label}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                      {stage.tool}, {stage.output}
                    </span>
                    {stage.latest ? (
                      <span className="mt-2 block truncate text-xs text-ice-800">
                        Latest: {stage.latest.title}
                      </span>
                    ) : null}
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ice-700">
                      Open
                      <ArrowRight
                        className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Mobile: the same journey as a vertical rail */}
        <ol className="mt-6 space-y-3 md:hidden">
          {data.stages.map((stage, index) => {
            const started = stage.count > 0;
            return (
              <li key={stage.key}>
                <Link
                  href={stage.href}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4",
                    started
                      ? "border-ice/40 bg-ice-50/70"
                      : "border-border bg-card/60",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11px] font-medium",
                      started
                        ? "border-ice/50 bg-ice/15 text-ice-800"
                        : "border-border text-muted-foreground",
                    )}
                    aria-hidden
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">
                      {stage.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {stage.tool}, {stage.output}
                    </span>
                    <span className="mt-1 block text-xs text-ice-800">
                      {started
                        ? `${stage.count} saved · latest: ${stage.latest?.title ?? "Not set"}`
                        : "Nothing saved yet"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </motion.section>

      {/* Numbers */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        aria-label="Business numbers"
      >
        <Stat label="Revenue" value={formatInr(data.money.revenue)} hint="from your ledger" />
        <Stat
          label="Profit"
          value={formatInr(data.money.profit)}
          hint={`${data.money.entries} ledger entries`}
        />
        <Stat label="Projects" value={String(data.totals.projects)} hint="saved artefacts" />
        <Stat label="Live pages" value={String(data.totals.sites)} hint="published" />
        <Stat
          label="Lessons"
          value={`${data.learning.completed}/${data.learning.total}`}
          hint="completed"
        />
        <Stat
          label="Conversations"
          value={String(data.assistant.conversations)}
          hint="with the AI Operator"
        />
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Next moves */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="surface relative overflow-hidden rounded-2xl border p-5 sm:p-6"
          aria-label="Recommended next moves"
        >
          <p className="ws-kicker">Recommended next moves</p>
          <h2 className="font-display mt-1 text-xl font-semibold tracking-tight">
            Where to go next
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Worked out from your saved work. Open one to keep moving.
          </p>
          <ul className="mt-5 space-y-3">
            {steps.map((step, index) => (
              <li key={step.title}>
                <Link
                  href={step.href}
                  className="cc-step group flex items-start gap-4 rounded-xl border border-border bg-card/60 p-4 transition-all duration-300 hover:border-ice/50 hover:bg-ice-50/60"
                >
                  <span
                    className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ice/30 bg-ice/10 font-mono text-xs text-ice-800"
                    aria-hidden
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">
                      {step.title}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                      {step.detail}
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ice-700">
                      {step.cta}
                      <ArrowRight
                        className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* AI Operator */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="surface relative overflow-hidden rounded-2xl border p-5 sm:p-6"
          aria-label="AI suggestions"
        >
          <p className="ws-kicker">AI Operator</p>
          <h2 className="font-display mt-1 text-xl font-semibold tracking-tight">
            Read your business
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The Operator looks at the same saved records and tells you what to do next.
            It never invents progress you have not made.
          </p>

          <Button
            className="mt-4 rounded-lg"
            onClick={askOperator}
            disabled={task.running}
            aria-busy={task.running}
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            {task.running ? "Working" : "Ask for my next moves"}
          </Button>

          {task.running ? (
            <ProgressPanel
              className="mt-5"
              stages={task.stages}
              running={task.running}
              elapsed={task.elapsed}
              error={task.error}
              onCancel={task.cancel}
            />
          ) : null}

          <AnimatePresence initial={false}>
            {task.status === "done" && task.result?.suggestions ? (
              <motion.div
                key="suggestions"
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 rounded-xl border border-ice/25 bg-ice-50/60 p-4"
              >
                <ol className="space-y-3">
                  {task.result.suggestions
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, index) => (
                      <li key={index} className="flex gap-3 text-sm leading-relaxed">
                        <span
                          className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-ice/30 bg-white/70 font-mono text-[11px] text-ice-800"
                          aria-hidden
                        >
                          {index + 1}
                        </span>
                        <span className="text-foreground/90">
                          {line.replace(/^\d+[.)]\s*/, "")}
                        </span>
                      </li>
                    ))}
                </ol>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {task.status === "error" && !task.running ? (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
            >
              {task.error ??
                "The AI could not be reached just now. The recommended next moves above are worked out from your data and are still accurate."}
            </div>
          ) : null}
        </motion.section>
      </div>

      {/* Activity */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="surface relative overflow-hidden rounded-2xl border p-5 sm:p-7"
        aria-label="Recent activity"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="ws-kicker">Activity</p>
            <h2 className="font-display mt-1 text-xl font-semibold tracking-tight">
              What you have done
            </h2>
          </div>
          <Link href="/projects" className="link-wipe text-sm text-ice-700">
            All projects
          </Link>
        </div>

        {data.activity.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-sm text-muted-foreground">
            Nothing saved yet. Every idea, plan, product, page, lesson and ledger entry you
            record shows up here.
          </p>
        ) : (
          <ol className="mt-6 space-y-2">
            {data.activity.map((item) => {
              const Icon = KIND_ICON[item.kind];
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="cc-activity flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-colors duration-300 hover:border-border hover:bg-background/60"
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ice/25 bg-ice/10"
                      aria-hidden
                    >
                      <Icon className="h-4 w-4 text-ice-700" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {item.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.detail}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {relativeTime(item.at)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </motion.section>

      {/* Quick access */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        aria-label="All tools"
      >
        <h2 className="font-display text-xl font-semibold tracking-tight">Every tool</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          All eight workspaces, one click away.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <li key={tool.href}>
                <Link
                  href={tool.href}
                  className="cc-tool group flex h-full flex-col gap-2 rounded-xl border border-border bg-card/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-ice/50 hover:shadow-[0_18px_40px_-28px_rgb(61_147_232/0.45)]"
                >
                  <span
                    className="grid h-9 w-9 place-items-center rounded-lg border border-ice/25 bg-ice/10"
                    aria-hidden
                  >
                    <Icon className="h-4 w-4 text-ice-700" />
                  </span>
                  <span className="text-sm font-medium text-foreground">{tool.label}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    {tool.blurb}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </motion.section>
    </div>
  );
}
