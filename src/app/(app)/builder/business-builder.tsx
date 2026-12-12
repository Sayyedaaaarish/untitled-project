"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Rocket, Palette, Tags, ListChecks, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ActionState } from "@/components/action-state";
import { SaveButton } from "@/components/save-project";
import { postJson } from "@/lib/client-api";
import { clearIdeaHandoff, readIdeaHandoff } from "@/lib/idea-handoff";
import type { BusinessPlan } from "@/lib/ai-prompts";

export function BusinessBuilder() {
  const searchParams = useSearchParams();
  const [idea, setIdea] = useState("");
  const [context, setContext] = useState<string | undefined>(undefined);
  const [plan, setPlan] = useState<BusinessPlan | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromIdea, setFromIdea] = useState(false);
  const autoStarted = useRef(false);

  const build = useCallback(
    async (ideaText: string, ideaContext?: string) => {
      setError(null);
      setPending(true);
      const { data, error: apiError } = await postJson<{ plan: BusinessPlan }>(
        "/api/ai/builder",
        { idea: ideaText, ideaContext },
      );
      setPending(false);
      if (apiError) {
        setError(apiError);
        return;
      }
      setPlan(data?.plan ?? null);
    },
    [],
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
    await build(idea);
  }

  return (
    <div className="space-y-8">
      {fromIdea ? (
        <Card className="surface border-emerald/30 bg-emerald/5">
          <CardContent className="pt-6 text-sm text-emerald-100">
            Your idea was transferred from the Idea Generator. The launch plan below is built
            around its budget, hours and first customers.
          </CardContent>
        </Card>
      ) : null}

      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Describe the business</CardTitle>
        </CardHeader>
        <CardContent>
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
            <ActionState
              pending={pending}
              error={error}
              success={null}
              submitLabel="Build the business plan"
              busyLabel="Building your plan…"
            >
              <div />
            </ActionState>
          </form>
        </CardContent>
      </Card>

      {plan ? (
        <div className="space-y-4">
          <Card className="surface">
            <CardHeader>
              <CardTitle className="text-lg">{plan.brandName}</CardTitle>
              <p className="text-sm text-muted-foreground">{plan.brandTagline}</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Executive summary
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {plan.executiveSummary}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-background/50 p-4">
                  <p className="flex items-center gap-2 text-xs font-medium">
                    <Tags className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                    Business model
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{plan.businessModel}</p>
                </div>
                <div className="rounded-lg border border-border bg-background/50 p-4">
                  <p className="flex items-center gap-2 text-xs font-medium">
                    <Palette className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                    Logo concept
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{plan.logoConcept}</p>
                </div>
              </div>
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Target market
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">{plan.targetMarket}</p>
              </div>

              <Separator />

              <div>
                <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Pricing strategy
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {plan.pricingStrategy.map((tier) => (
                    <div key={tier.tier} className="rounded-lg border border-border bg-background/50 p-4">
                      <p className="text-sm font-medium">{tier.tier}</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-emerald-200">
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
              </div>

              <Separator />

              <div>
                <h2 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  <Rocket className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                  Launch roadmap
                </h2>
                <div className="mt-3 space-y-3">
                  {plan.launchRoadmap.map((phase) => (
                    <div key={phase.phase} className="rounded-lg border border-border bg-background/50 p-4">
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
              </div>

              {plan.dayByDayLaunchPlan?.length ? (
                <div>
                  <h2 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                    Your step-by-step launch plan
                  </h2>
                  <ol className="mt-3 space-y-2">
                    {plan.dayByDayLaunchPlan.map((step) => (
                      <li
                        key={step.day}
                        className="rounded-lg border border-border bg-background/50 p-3"
                      >
                        <p className="text-sm font-medium">{step.day}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{step.action}</p>
                        <p className="mt-1 text-xs text-emerald-200/90">Done when: {step.doneWhen}</p>
                      </li>
                    ))}
                  </ol>
                </div>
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
                    <ListChecks className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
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
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
