"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lightbulb,
  Save,
  Target,
  Coins,
  Clock,
  Swords,
  Rocket,
  RefreshCw,
  Wallet,
  CalendarDays,
  Users,
  Wrench,
  Percent,
  ShieldAlert,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ToolWorkspace } from "@/components/workspace/tool-workspace";
import { ProgressPanel } from "@/components/workspace/progress-panel";
import { ResultBlock, ResultPanel } from "@/components/workspace/result-panel";
import { InputConsole } from "@/components/workspace/input-console";
import { CopyButton } from "@/components/workspace/copy-button";
import { notifyError, notifySuccess } from "@/components/motion/notify";
import { postJson } from "@/lib/client-api";
import { useAiTask } from "@/lib/use-ai-task";
import { useSession } from "@/lib/auth-client";
import { writeIdeaHandoff } from "@/lib/idea-handoff";
import { ideaToText } from "@/lib/artifact-text";
import type { Idea } from "@/lib/ai-prompts";

function buildContext(idea: Idea): string {
  return [
    `Idea name: ${idea.name}`,
    `Tagline: ${idea.tagline}`,
    `Target customers: ${idea.targetCustomers}`,
    `Monetization: ${idea.monetization.join("; ")}`,
    `Startup cost: ${idea.startupCost.total}`,
    `Startup cost items: ${idea.startupCost.items.join("; ")}`,
    `Gross margin: ${idea.profitMargins.grossMargin}. Net margin: ${idea.profitMargins.netMargin}`,
    `Monthly expenses: ${idea.profitMargins.monthlyExpenses.join("; ")}`,
    `Validation success criteria: ${idea.validationStrategy.successCriteria}`,
    `Spend limit before validation: ${idea.validationStrategy.spendLimit}`,
    `Risks: ${idea.risks.join("; ")}`,
    `Competitors: ${idea.competitorAnalysis.competitors.join("; ")}`,
    `Edge to own: ${idea.competitorAnalysis.yourEdge}`,
    `Standing out: ${idea.differentiation.join("; ")}`,
    `Seven day plan: ${idea.sevenDayPlan.join("; ")}`,
  ].join("\n");
}

export function IdeaGenerator() {
  const router = useRouter();
  const { data: session } = useSession();
  const [skills, setSkills] = useState("");
  const [interests, setInterests] = useState("");
  const [budget, setBudget] = useState("₹5,000");
  const [time, setTime] = useState("10 hours per week");
  const [market, setMarket] = useState("");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [building, setBuilding] = useState<string | null>(null);
  const task = useAiTask<{ ideas: Idea[] }>();

  const generate = useCallback(async () => {
    const data = await task.run("/api/ai/ideas", {
      skills,
      interests,
      budget,
      time,
      market,
      count: 1,
    });
    if (data?.ideas?.length) setIdeas(data.ideas);
  }, [task, skills, interests, budget, time, market]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await generate();
  }

  async function save(idea: Idea) {
    if (!session?.user) {
      notifyError("Sign in to save this idea", "Saved ideas live in My Projects.");
      return;
    }
    const { error: apiError } = await postJson("/api/projects", {
      kind: "idea",
      title: idea.name,
      summary: idea.tagline,
      content: { idea },
    });
    if (apiError) {
      notifyError("Could not save the idea", apiError);
      return;
    }
    setSaved((prev) => [...prev, idea.name]);
    notifySuccess("Idea saved", `“${idea.name}” is in My Projects.`);
  }

  async function buildThis(idea: Idea) {
    setBuilding(idea.name);
    writeIdeaHandoff({
      idea: `${idea.name}, ${idea.tagline}. ${idea.description}`,
      context: buildContext(idea),
    });
    router.push("/builder?from=idea");
  }

  const briefSummary =
    [skills, interests, budget, time, market].filter(Boolean).join(" · ") ||
    "No brief yet";

  return (
    <ToolWorkspace
      tool="ideas"
      title="AI Business Idea Generator"
      description="Tell the engine what you can do and what you have. It returns one idea you can launch with real money, customers, pricing, competition and the first seven days."
      status={
        task.status === "running"
          ? "running"
          : task.status === "error"
            ? "error"
            : ideas.length
              ? "done"
              : "idle"
      }
      elapsed={task.elapsed}
    >
      <InputConsole
        title="Your starting point"
        description="The more specific this is, the more launchable the idea."
        collapsed={ideas.length > 0}
        summary={briefSummary}
      >
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="skills">Your skills</Label>
              <Input
                id="skills"
                placeholder="Graphic design, teaching, cooking"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interests">Your interests</Label>
              <Input
                id="interests"
                placeholder="Fitness, travel, tech"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget">Starting budget</Label>
              <Input
                id="budget"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Hours available each week</Label>
              <Input
                id="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="market">Preferred market (optional)</Label>
            <Input
              id="market"
              placeholder="India, global, local only"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            className="pressable-lift w-full rounded-lg"
            disabled={task.running}
          >
            {task.running ? "Generating…" : "Generate business idea"}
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
              onClick={generate}
              disabled={task.running}
            >
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {ideas.map((idea) => (
        <ResultPanel
          key={idea.name}
          eyebrow="Generated idea"
          title={idea.name}
          subtitle={idea.tagline}
          actions={
            <>
              <CopyButton value={ideaToText(idea)} label="Copy idea" variant="outline" />
              <Button
                variant="outline"
                className="rounded-lg"
                onClick={() => save(idea)}
                disabled={saved.includes(idea.name)}
              >
                <Save className="mr-2 h-4 w-4" aria-hidden />
                {saved.includes(idea.name) ? "Saved" : "Save"}
              </Button>
            </>
          }
        >
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={
                  idea.difficulty === "low"
                    ? "border-ice/40 text-ice-800"
                    : "border-amber-400/40 text-amber-200"
                }
              >
                {idea.difficulty} difficulty
              </Badge>
              <Badge variant="outline">First sale in {idea.timeToFirstSale}</Badge>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {idea.description}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <Target className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Target customers
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">{idea.targetCustomers}</p>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <Swords className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Competition
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">{idea.competition}</p>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <Coins className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Monetization
                </p>
                <ul className="mt-1.5 space-y-1 text-sm text-muted-foreground">
                  {idea.monetization.map((m) => (
                    <li key={m}>• {m}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <Clock className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Revenue &amp; timing
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {idea.estimatedMonthlyRevenue}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  First sale in {idea.timeToFirstSale}
                </p>
                <p className="mt-2 rounded-md border border-amber-400/30 bg-amber-400/5 p-2 text-xs text-amber-100/90">
                  This is an estimate that depends on your effort and market conditions, not
                  guaranteed income. {idea.revenueRealityCheck}
                </p>
              </div>
            </div>

            <Separator />

            <div className="rounded-lg border border-ice/25 bg-ice/5 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-ice-900">
                <Wallet className="h-3.5 w-3.5" aria-hidden />
                Startup cost: {idea.startupCost.total}
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {idea.startupCost.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <ResultBlock title="Your first 7 days" icon={<CalendarDays className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <ol className="space-y-2">
                {idea.sevenDayPlan.map((day) => (
                  <li
                    key={day}
                    className="rounded-lg border border-border bg-background/50 p-3 text-sm text-muted-foreground"
                  >
                    {day}
                  </li>
                ))}
              </ol>
            </ResultBlock>

            <ResultBlock title="How to find your first 10 customers" icon={<Users className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <ol className="space-y-1.5 text-sm text-muted-foreground">
                {idea.firstTenCustomers.map((customer) => (
                  <li key={customer}>{customer}</li>
                ))}
              </ol>
            </ResultBlock>

            <ResultBlock title="Free tools to launch" icon={<Wrench className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <ul className="grid gap-2 sm:grid-cols-2">
                {idea.freeTools.map((tool) => (
                  <li
                    key={tool}
                    className="rounded-lg border border-border bg-background/50 p-3 text-sm text-muted-foreground"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </ResultBlock>

            <div className="rounded-lg border border-border bg-background/50 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Percent className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                Margins and running expenses
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Gross margin</p>
                  <p className="text-sm text-foreground">{idea.profitMargins.grossMargin}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Net margin</p>
                  <p className="text-sm text-foreground">{idea.profitMargins.netMargin}</p>
                </div>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {idea.profitMargins.monthlyExpenses.map((expense) => (
                  <li key={expense}>{expense}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">{idea.profitMargins.note}</p>
            </div>

            <ResultBlock title="Risks and challenges" icon={<ShieldAlert className="h-3.5 w-3.5 text-amber-300" aria-hidden />}>
              <ul className="space-y-2">
                {idea.risks.map((risk) => (
                  <li
                    key={risk}
                    className="rounded-lg border border-amber-400/25 bg-amber-400/5 p-3 text-sm text-muted-foreground"
                  >
                    {risk}
                  </li>
                ))}
              </ul>
            </ResultBlock>

            <ResultBlock title="Competitor analysis" icon={<ScanSearch className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <ul className="grid gap-2 sm:grid-cols-2">
                {idea.competitorAnalysis.competitors.map((competitor) => (
                  <li
                    key={competitor}
                    className="rounded-lg border border-border bg-background/50 p-3 text-sm text-muted-foreground"
                  >
                    {competitor}
                  </li>
                ))}
              </ul>
              <p className="mt-2 rounded-lg border border-ice/25 bg-ice/5 p-3 text-sm text-ice-900">
                Your edge: {idea.competitorAnalysis.yourEdge}
              </p>
            </ResultBlock>

            <div className="rounded-lg border border-border bg-background/50 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Rocket className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                Validate before you spend
              </p>
              <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {idea.validationStrategy.steps.map((step, i) => (
                  <li key={step}>
                    <span className="mr-2 font-mono text-xs text-ice-700/80">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-sm text-foreground">
                Go / no-go criteria: {idea.validationStrategy.successCriteria}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Keep validation spending under {idea.validationStrategy.spendLimit}.
              </p>
            </div>

            <ResultBlock title="Three ways to stand out" icon={<Sparkles className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {idea.differentiation.map((point) => (
                  <li key={point}>• {point}</li>
                ))}
              </ul>
            </ResultBlock>

            <Separator />

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="pressable-lift flex-1 rounded-lg"
                onClick={generate}
                disabled={task.running}
              >
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
                Generate Another
              </Button>
              <Button
                className="pressable-lift flex-1 rounded-lg"
                onClick={() => buildThis(idea)}
                disabled={building === idea.name}
              >
                <Rocket className="mr-2 h-4 w-4" aria-hidden />
                {building === idea.name ? "Opening builder…" : "Build This Business"}
              </Button>
            </div>
          </div>
        </ResultPanel>
      ))}
    </ToolWorkspace>
  );
}
