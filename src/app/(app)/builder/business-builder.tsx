"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Rocket, Palette, Tags, ListChecks, CalendarDays, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ToolWorkspace } from "@/components/workspace/tool-workspace";
import { ProgressPanel } from "@/components/workspace/progress-panel";
import { ResultBlock, ResultPanel } from "@/components/workspace/result-panel";
import { InputConsole } from "@/components/workspace/input-console";
import { CopyButton } from "@/components/workspace/copy-button";
import { SaveButton } from "@/components/save-project";
import { useAiTask } from "@/lib/use-ai-task";
import { clearIdeaHandoff, readIdeaHandoff } from "@/lib/idea-handoff";
import { planToText } from "@/lib/artifact-text";
import type { BusinessPlan } from "@/lib/ai-prompts";

export function BusinessBuilder() {
  const searchParams = useSearchParams();
  const [idea, setIdea] = useState("");
  const [context, setContext] = useState<string | undefined>(undefined);
  const [plan, setPlan] = useState<BusinessPlan | null>(null);
  const [fromIdea, setFromIdea] = useState(false);
  const autoStarted = useRef(false);
  const task = useAiTask<{ plan: BusinessPlan }>();

  const build = useCallback(
    async (ideaText: string, ideaContext?: string) => {
      const data = await task.run("/api/ai/builder", { idea: ideaText, ideaContext });
      if (data?.plan) setPlan(data.plan);
    },
    [task],
  );

  useEffect(() => {
    if (autoStarted.current) return;
    if (searchParams.get("from") !== "idea") return;
    const handoff = readIdeaHandoff();
    if (!handoff?.idea) return;
    autoStarted.current = true;
    setIdea(handoff.idea);
    setContext(handoff.context);
    setFromIdea(true);
    clearIdeaHandoff();
    void build(handoff.idea, handoff.context);
  }, [build, searchParams]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await build(idea, context);
  }

  return (
    <ToolWorkspace
      tool="builder"
      title="AI Business Builder"
      description="Turn an idea into a launchable business plan: the model, the pricing, the roadmap and a day-by-day plan you can start on tomorrow."
      status={
        task.status === "running"
          ? "running"
          : task.status === "error"
            ? "error"
            : plan
              ? "done"
              : "idle"
      }
      elapsed={task.elapsed}
    >
      {fromIdea ? (
        <Card className="surface border-ice/30 bg-ice/5">
          <CardContent className="pt-6 text-sm text-ice-900">
            Your idea was transferred from the Idea Generator. The launch plan below is built
            around its budget, hours and first customers.
          </CardContent>
        </Card>
      ) : null}

      <InputConsole
        title="Describe the business"
        description="One or two sentences is enough, the builder turns it into a full plan."
        collapsed={Boolean(plan)}
        summary={idea || "No brief yet"}
      >
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="idea">Your idea</Label>
            <Textarea
              id="idea"
              rows={4}
              placeholder="A weekly meal-planning subscription for busy parents in Indian cities, delivered as a printable kit."
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              required
            />
          </div>
          <Button
            type="submit"
            className="pressable-lift w-full rounded-lg"
            disabled={task.running}
          >
            {task.running ? "Building your plan…" : "Build the business plan"}
          </Button>
        </form>
      </InputConsole>

      {task.running ? (
        <ProgressPanel
          stages={task.stages}
          running
          elapsed={task.elapsed}
          error={task.error}
              onCancel={task.cancel}
            />
      ) : null}

      {task.error && !task.running ? (
        <Card className="surface border-destructive/40">
          <CardContent className="pt-6">
            <p role="alert" className="text-sm text-destructive">
              {task.error}
            </p>
            <Button
              variant="outline"
              className="mt-4 rounded-lg"
              onClick={() => build(idea, context)}
              disabled={task.running}
            >
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {plan ? (
        <ResultPanel
          eyebrow="Business plan"
          title={plan.brandName}
          subtitle={plan.brandTagline}
          tone="ice"
          actions={<CopyButton value={planToText(plan)} label="Copy plan" variant="outline" />}
        >
          <div className="space-y-6">
            <ResultBlock title="Executive summary">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {plan.executiveSummary}
              </p>
            </ResultBlock>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium">
                  <Tags className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Business model
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">{plan.businessModel}</p>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium">
                  <Palette className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Logo concept
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">{plan.logoConcept}</p>
              </div>
            </div>

            <ResultBlock title="Target market">
              <p className="text-sm text-muted-foreground">{plan.targetMarket}</p>
            </ResultBlock>

            <Separator />

            <ResultBlock title="Pricing strategy">
              <div className="grid gap-3 sm:grid-cols-3">
                {plan.pricingStrategy.map((tier) => (
                  <div
                    key={tier.tier}
                    className="rounded-lg border border-border bg-background/50 p-4"
                  >
                    <p className="text-sm font-medium">{tier.tier}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-ice-800">
                      {tier.price}
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {tier.includes.map((inc) => (
                        <li key={inc}>• {inc}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </ResultBlock>

            <Separator />

            <ResultBlock
              title="Launch roadmap"
              icon={<Rocket className="h-3.5 w-3.5 text-ice-700" aria-hidden />}
            >
              <div className="space-y-3">
                {plan.launchRoadmap.map((phase) => (
                  <div
                    key={phase.phase}
                    className="rounded-lg border border-border bg-background/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">{phase.phase}</p>
                      <Badge variant="outline">{phase.weeks}</Badge>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                      {phase.tasks.map((task) => (
                        <li key={task}>• {task}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </ResultBlock>

            {plan.dayByDayLaunchPlan?.length ? (
              <ResultBlock
                title="Your step-by-step launch plan"
                icon={<CalendarDays className="h-3.5 w-3.5 text-ice-700" aria-hidden />}
              >
                <ol className="space-y-2">
                  {plan.dayByDayLaunchPlan.map((step) => (
                    <li
                      key={step.day}
                      className="rounded-lg border border-border bg-background/50 p-3"
                    >
                      <p className="text-sm font-medium">{step.day}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{step.action}</p>
                      <p className="mt-1 text-xs text-ice-800/90">
                        Done when: {step.doneWhen}
                      </p>
                    </li>
                  ))}
                </ol>
              </ResultBlock>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="text-xs font-medium">Key metrics</p>
                <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                  {plan.keyMetrics.map((m) => (
                    <li key={m.metric}>
                      <span className="text-foreground">{m.metric}</span>: {m.target}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium">
                  <ListChecks className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Risks to manage
                </p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {plan.risks.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <SaveButton
              kind="plan"
              title={plan.brandName}
              summary={plan.brandTagline}
              content={{ plan }}
            />
          </div>
        </ResultPanel>
      ) : null}
    </ToolWorkspace>
  );
}
