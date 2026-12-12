"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Compass,
  Lightbulb,
  Loader2,
  Rocket,
  Sprout,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postJson } from "@/lib/client-api";

type Goal = "earn" | "launch" | "grow" | "organise";
type Stage = "idea" | "early" | "revenue" | "scaling";
type Focus = "ideas" | "products" | "websites" | "marketing" | "money";

const GOALS: { value: Goal; label: string; detail: string; icon: typeof Rocket }[] = [
  { value: "earn", label: "Start earning", detail: "Build a first income stream.", icon: Wallet },
  { value: "launch", label: "Launch a business", detail: "Go from idea to a real offer.", icon: Rocket },
  { value: "grow", label: "Grow what I have", detail: "Scale revenue and marketing.", icon: TrendingUp },
  { value: "organise", label: "Get my money organised", detail: "See what is real and planned.", icon: Compass },
];

const STAGES: { value: Stage; label: string; detail: string; icon: typeof Rocket }[] = [
  { value: "idea", label: "Just an idea", detail: "Nothing built yet.", icon: Lightbulb },
  { value: "early", label: "Early stage", detail: "Working on the first version.", icon: Sprout },
  { value: "revenue", label: "Earning already", detail: "Revenue exists, not yet stable.", icon: Target },
  { value: "scaling", label: "Scaling", detail: "Working, growing fast.", icon: TrendingUp },
];

const FOCUSES: { value: Focus; label: string; detail: string; icon: typeof Rocket }[] = [
  { value: "ideas", label: "Find a business idea", detail: "Ideas matched to your situation.", icon: Lightbulb },
  { value: "products", label: "Create a product", detail: "Digital products you can sell.", icon: Compass },
  { value: "websites", label: "Launch a website", detail: "A landing page that is live.", icon: Rocket },
  { value: "marketing", label: "Market it", detail: "Campaigns and content plans.", icon: Target },
  { value: "money", label: "Track my money", detail: "Actuals, projections and targets.", icon: Wallet },
];

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [monthlyGoal, setMonthlyGoal] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps = [
    { title: "What brings you here?", body: "We use this to shape your first dashboard." },
    { title: "Where are you today?", body: "No judgement — it only changes what we suggest." },
    { title: "What should we build first?", body: "One focus. You can change it later." },
  ];

  async function finish() {
    if (!goal || !stage || !focus) return;
    setPending(true);
    setError(null);
    const rupees = Number.parseInt(monthlyGoal, 10);
    const { error: submitError } = await postJson("/api/onboarding", {
      goal,
      stage,
      focus,
      monthlyGoal: Number.isFinite(rupees) && rupees > 0 ? rupees : 0,
    });
    setPending(false);
    if (submitError) {
      setError(`${submitError} Try again — nothing was saved.`);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Card className="surface">
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
            PRIVATE BETA · STEP {step + 1} OF {steps.length}
          </p>
          <div className="flex gap-1.5" aria-hidden>
            {steps.map((_, index) => (
              <span
                key={index}
                className={`h-1.5 w-8 rounded-full ${
                  index <= step ? "bg-emerald-300" : "bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>
        <CardTitle className="text-2xl">{steps[step].title}</CardTitle>
        <CardDescription>{steps[step].body}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {step === 0 ? (
          <OptionGrid
            options={GOALS}
            value={goal}
            onSelect={(value) => setGoal(value as Goal)}
          />
        ) : null}

        {step === 1 ? (
          <OptionGrid
            options={STAGES}
            value={stage}
            onSelect={(value) => setStage(value as Stage)}
          />
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <OptionGrid
              options={FOCUSES}
              value={focus}
              onSelect={(value) => setFocus(value as Focus)}
            />
            <div className="space-y-2">
              <Label htmlFor="monthly-goal">
                Monthly revenue target (optional, in rupees)
              </Label>
              <Input
                id="monthly-goal"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                placeholder="50000"
                value={monthlyGoal}
                onChange={(event) => setMonthlyGoal(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Used to set your first target on the dashboard. Leave it empty if you are not sure.
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="outline"
            className="rounded-lg"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0 || pending}
          >
            Back
          </Button>
          {step < steps.length - 1 ? (
            <Button
              type="button"
              className="rounded-lg"
              onClick={() => setStep((current) => current + 1)}
              disabled={step === 0 ? !goal : !stage}
            >
              Continue
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button type="button" className="rounded-lg" onClick={finish} disabled={!focus || pending}>
              {pending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Setting things up…
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" aria-hidden />
                  Finish setup
                </>
              )}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

type Option = { value: string; label: string; detail: string; icon: typeof Rocket };

function OptionGrid({
  options,
  value,
  onSelect,
}: {
  options: Option[];
  value: string | null;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const selected = value === option.value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onSelect(option.value)}
            aria-pressed={selected}
            className={`flex min-h-[88px] items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              selected
                ? "border-emerald/50 bg-emerald/10"
                : "border-border bg-card/50 hover:border-emerald/30 hover:bg-white/5"
            }`}
          >
            <span
              className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                selected ? "bg-emerald/20 text-emerald-200" : "bg-white/5 text-muted-foreground"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{option.label}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{option.detail}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
