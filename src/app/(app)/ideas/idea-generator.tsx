"use client";

import { useState } from "react";
import { Lightbulb, Save, Target, Coins, Clock, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ActionState } from "@/components/action-state";
import { postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";
import type { Idea } from "@/lib/ai-prompts";

export function IdeaGenerator() {
  const { data: session } = useSession();
  const [skills, setSkills] = useState("");
  const [interests, setInterests] = useState("");
  const [budget, setBudget] = useState("₹5,000");
  const [time, setTime] = useState("10 hours per week");
  const [market, setMarket] = useState("");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);
    const { data, error: apiError } = await postJson<{ ideas: Idea[] }>("/api/ai/ideas", {
      skills,
      interests,
      budget,
      time,
      market,
      count: 1,
    });
    setPending(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setIdeas(data?.ideas ?? []);
  }

  async function save(idea: Idea) {
    if (!session?.user) {
      setNotice("Sign in to save this idea to your projects.");
      return;
    }
    const { error: apiError } = await postJson("/api/projects", {
      kind: "idea",
      title: idea.name,
      summary: idea.tagline,
      content: { idea },
    });
    if (apiError) {
      setError(apiError);
      return;
    }
    setSaved((prev) => [...prev, idea.name]);
    setNotice(`“${idea.name}” saved to My Projects.`);
  }

  return (
    <div className="space-y-8">
      <Card className="surface">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lightbulb className="h-4 w-4 text-emerald-300" aria-hidden />
            Your starting point
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={generate} className="space-y-4" noValidate>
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
            <ActionState
              pending={pending}
              error={error}
              success={notice}
              submitLabel="Generate business idea"
              busyLabel="Thinking it through…"
            >
              <div />
            </ActionState>
          </form>
        </CardContent>
      </Card>

      {ideas.length ? (
        <div className="space-y-4">
          {ideas.map((idea) => (
            <Card key={idea.name} className="surface">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">{idea.name}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">{idea.tagline}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      idea.difficulty === "low"
                        ? "border-emerald/40 text-emerald-200"
                        : "border-amber-400/40 text-amber-200"
                    }
                  >
                    {idea.difficulty} difficulty
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="text-sm leading-relaxed text-muted-foreground">{idea.description}</p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-background/50 p-4">
                    <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                      <Target className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                      Target customers
                    </p>
                    <p className="mt-1.5 text-sm text-muted-foreground">{idea.targetCustomers}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/50 p-4">
                    <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                      <Swords className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                      Competition
                    </p>
                    <p className="mt-1.5 text-sm text-muted-foreground">{idea.competition}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/50 p-4">
                    <p className="flex items-center gap-2 text-xs font-medium text-foreground">
                      <Coins className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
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
                      <Clock className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                      Revenue & timing
                    </p>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {idea.estimatedMonthlyRevenue}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      First sale in {idea.timeToFirstSale}
                    </p>
                  </div>
                </div>

                <Separator />

                <div>
                  <p className="text-xs font-medium text-foreground">First steps</p>
                  <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    {idea.firstSteps.map((step, i) => (
                      <li key={step}>
                        <span className="mr-2 font-mono text-xs text-emerald-300/80">
                          {i + 1}.
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <Button
                  variant="outline"
                  className="w-full rounded-lg"
                  onClick={() => save(idea)}
                >
                  <Save className="mr-2 h-4 w-4" aria-hidden />
                  {saved.includes(idea.name) ? "Saved" : "Save to my projects"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
