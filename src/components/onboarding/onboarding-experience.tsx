"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Lightbulb,
  Rocket,
  Sparkles,
  Sprout,
  Target,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postJson } from "@/lib/client-api";
import { ToolTour } from "@/components/onboarding/tool-tour";

export type OnboardingGoal = "earn" | "launch" | "grow" | "organise";
export type OnboardingStage = "idea" | "early" | "revenue" | "scaling";
export type OnboardingFocus = "ideas" | "products" | "websites" | "marketing" | "money";

export type OnboardingPreferences = {
  goal?: string | null;
  stage?: string | null;
  focus?: string | null;
  founderName?: string | null;
  founderFocus?: string | null;
  monthlyGoal?: number | null;
};

type Props = {
  userName: string;
  initial: OnboardingPreferences & {
    completed: boolean;
    skipped: boolean;
    tourCompleted: boolean;
  };
};

const GOALS: { value: OnboardingGoal; label: string; detail: string; icon: LucideIcon }[] = [
  {
    value: "earn",
    label: "Start earning",
    detail: "Build a first income stream from what I already know.",
    icon: Wallet,
  },
  {
    value: "launch",
    label: "Launch a business",
    detail: "Go from an idea to something customers can pay for.",
    icon: Rocket,
  },
  {
    value: "grow",
    label: "Grow what I have",
    detail: "Get more customers and better margins from a running business.",
    icon: TrendingUp,
  },
  {
    value: "organise",
    label: "Get my money organised",
    detail: "See what is real, what is planned, and what to do next.",
    icon: Compass,
  },
];

const STAGES: { value: OnboardingStage; label: string; detail: string; icon: LucideIcon }[] = [
  { value: "idea", label: "Just an idea", detail: "Nothing built yet.", icon: Lightbulb },
  { value: "early", label: "Early stage", detail: "Working on the first version.", icon: Sprout },
  { value: "revenue", label: "Earning already", detail: "Revenue exists, not yet stable.", icon: Target },
  { value: "scaling", label: "Scaling", detail: "Working, and growing fast.", icon: TrendingUp },
];

const FOCUSES: { value: OnboardingFocus; label: string; detail: string; icon: LucideIcon }[] = [
  { value: "ideas", label: "Find a business idea", detail: "Ideas matched to your situation.", icon: Lightbulb },
  { value: "products", label: "Create a product", detail: "Digital products you can sell.", icon: Sparkles },
  { value: "websites", label: "Launch a website", detail: "A landing page that goes live.", icon: Rocket },
  { value: "marketing", label: "Market it", detail: "Campaign plans and ready-to-post content.", icon: Target },
  { value: "money", label: "Track my money", detail: "Actuals, projections and targets.", icon: Wallet },
];

const INTRO_BEATS = [
  {
    kicker: "One workspace",
    title: "Eight tools, one plan",
    body: "Idea, plan, product, page, campaign, numbers, lessons and an assistant — all in the same place, all moving together.",
  },
  {
    kicker: "Real numbers",
    title: "Only what you record",
    body: "Your dashboard is built from the entries you make. WEALTHOS never invents revenue, profit or market data.",
  },
  {
    kicker: "Real work",
    title: "AI that does the work",
    body: "Every generator shows you the steps it is running, so you know the output came from the model and not from a template.",
  },
];

const STEP_TITLES = [
  "Welcome",
  "What WEALTHOS is",
  "Your founder profile",
  "Your goals",
  "Your experience",
  "Your workspace",
  "Your tools",
];

export function OnboardingExperience({ userName, initial }: Props) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const firstName = userName?.split(" ")[0] || "there";
  const hasHistory = Boolean(initial.completed || initial.skipped);

  const [mode, setMode] = useState<"flow" | "returning">(
    hasHistory ? "returning" : "flow",
  );
  const [step, setStep] = useState(0);
  const [beat, setBeat] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [goal, setGoal] = useState<OnboardingGoal | null>(
    (initial.goal as OnboardingGoal) ?? null,
  );
  const [stage, setStage] = useState<OnboardingStage | null>(
    (initial.stage as OnboardingStage) ?? null,
  );
  const [focus, setFocus] = useState<OnboardingFocus | null>(
    (initial.focus as OnboardingFocus) ?? null,
  );
  const [founderName, setFounderName] = useState(initial.founderName ?? "");
  const [founderFocus, setFounderFocus] = useState(initial.founderFocus ?? "");
  const [monthlyGoal, setMonthlyGoal] = useState(
    initial.monthlyGoal ? String(Math.round(initial.monthlyGoal / 100)) : "",
  );

  const persist = useCallback(async (patch: Record<string, unknown>) => {
    const { error: apiError } = await postJson("/api/onboarding", patch);
    if (apiError) setError(`We could not save that: ${apiError}`);
  }, []);

  const rupees = Number.parseInt(monthlyGoal, 10);
  const monthlyGoalValue = Number.isFinite(rupees) && rupees > 0 ? rupees : 0;

  const ventureName = useMemo(
    () => founderName.trim() || "your venture",
    [founderName],
  );

  async function skip() {
    setPending(true);
    await persist({ skipped: true });
    setPending(false);
    router.push("/dashboard");
    router.refresh();
  }

  async function goToStep(next: number) {
    setStep(next);
    if (next === 3) {
      await persist({ founderName: founderName.trim(), founderFocus: founderFocus.trim() });
    }
    if (next === 4) {
      await persist({
        goal: goal ?? undefined,
        monthlyGoal: monthlyGoalValue,
      });
    }
    if (next === 5) {
      await persist({ stage: stage ?? undefined });
    }
  }

  async function finish(withTour: boolean) {
    setPending(true);
    setError(null);
    const { error: apiError } = await postJson("/api/onboarding", {
      founderName: founderName.trim() || undefined,
      founderFocus: founderFocus.trim() || undefined,
      goal: goal ?? undefined,
      stage: stage ?? undefined,
      focus: focus ?? undefined,
      monthlyGoal: monthlyGoalValue,
      completed: true,
      tourCompleted: withTour || initial.tourCompleted,
    });
    setPending(false);
    if (apiError) {
      setError(`We could not save that: ${apiError}`);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  const canContinue =
    step === 0
      ? true
      : step === 1
        ? true
        : step === 2
          ? founderName.trim().length > 0
          : step === 3
            ? Boolean(goal)
            : step === 4
              ? true
              : step === 5
                ? Boolean(focus)
                : true;

  const variants = {
    enter: (direction: number) => ({
      opacity: 0,
      x: reduceMotion ? 0 : direction * 40,
      scale: reduceMotion ? 1 : 0.99,
    }),
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (direction: number) => ({
      opacity: 0,
      x: reduceMotion ? 0 : direction * -40,
      scale: reduceMotion ? 1 : 0.99,
    }),
  };

  if (mode === "returning") {
    return (
      <ReturningPanel
        firstName={firstName}
        goal={goal}
        stage={stage}
        focus={focus}
        founderName={founderName}
        monthlyGoal={monthlyGoalValue}
        onOpenDashboard={() => {
          router.push("/dashboard");
          router.refresh();
        }}
        onReplayTour={() => {
          setMode("flow");
          setStep(6);
        }}
        onEdit={() => {
          setMode("flow");
          setStep(2);
        }}
      />
    );
  }

  return (
    <div className="ob-shell relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl">
      <div className="ob-aurora" aria-hidden />

      <div className="relative px-4 py-6 sm:px-8 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ice/15 ring-1 ring-ice/30">
              <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
            </span>
            <span className="text-sm font-semibold tracking-[0.2em]">WEALTHOS</span>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden text-xs font-medium tracking-[0.2em] text-ice-700/80 sm:block">
              {STEP_TITLES[step].toUpperCase()}
            </p>
            <div className="flex gap-1.5" aria-hidden>
              {STEP_TITLES.map((title, index) => (
                <span
                  key={title}
                  className={`h-1.5 rounded-full transition-all ${
                    index <= step ? "w-6 bg-ice-500" : "w-3 bg-ice-200"
                  }`}
                />
              ))}
            </div>
          </div>
        </header>

        <div className="mt-8 min-h-[26rem] sm:mt-10">
          <AnimatePresence mode="wait" custom={1} initial={false}>
            <motion.div
              key={step}
              custom={1}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 ? (
                <WelcomeStep
                  firstName={firstName}
                  onStart={() => goToStep(1)}
                  onSkip={skip}
                />
              ) : null}

              {step === 1 ? (
                <IntroStep
                  beat={beat}
                  setBeat={setBeat}
                  onSkipStep={() => goToStep(2)}
                />
              ) : null}

              {step === 2 ? (
                <ProfileStep
                  founderName={founderName}
                  setFounderName={setFounderName}
                  founderFocus={founderFocus}
                  setFounderFocus={setFounderFocus}
                />
              ) : null}

              {step === 3 ? (
                <GoalsStep
                  goal={goal}
                  setGoal={setGoal}
                  monthlyGoal={monthlyGoal}
                  setMonthlyGoal={setMonthlyGoal}
                />
              ) : null}

              {step === 4 ? (
                <ExperienceStep stage={stage} setStage={setStage} />
              ) : null}

              {step === 5 ? (
                <SummaryStep
                  firstName={firstName}
                  ventureName={ventureName}
                  founderFocus={founderFocus}
                  goal={goal}
                  focus={focus}
                  monthlyGoal={monthlyGoalValue}
                  setFocus={setFocus}
                />
              ) : null}

              {step === 6 ? (
                <section className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight">
                      Eight tools, ready when you are
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                      This is your workspace. Click any tool to open it, or let the tour
                      walk you through them.
                    </p>
                  </div>
                  <ToolTour
                    onFinish={() => finish(true)}
                    isFinishing={pending}
                  />
                </section>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}

        {step !== 0 && step !== 1 && step !== 6 ? (
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              className="pressable rounded-lg"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
            >
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
              Back
            </Button>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="ghost"
                className="rounded-lg"
                onClick={skip}
                disabled={pending}
              >
                Skip onboarding
              </Button>
              <Button
                type="button"
                className="pressable-lift rounded-lg"
                onClick={() => {
                  if (step === 5) {
                    void finish(false);
                    return;
                  }
                  void goToStep(step + 1);
                }}
                disabled={!canContinue || pending}
              >
                {step === 5 ? (
                  <>
                    <Check className="mr-2 h-4 w-4" aria-hidden />
                    Enter my workspace
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function WelcomeStep({
  firstName,
  onStart,
  onSkip,
}: {
  firstName: string;
  onStart: () => void;
  onSkip: () => void;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <section className="mx-auto max-w-3xl py-6 text-center sm:py-12">
      <motion.p
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-xs font-medium tracking-[0.3em] text-ice-700/80"
      >
        WELCOME
      </motion.p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">
        {`Welcome, ${firstName}`.split(" ").map((word, index) => (
          <motion.span
            key={`${word}-${index}`}
            className="inline-block"
            initial={reduceMotion ? false : { opacity: 0, y: 22, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              duration: 0.7,
              delay: reduceMotion ? 0 : 0.15 + index * 0.12,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
            {index < 2 ? " " : ""}
          </motion.span>
        ))}
      </h1>
      <motion.p
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.35 }}
        className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base"
      >
        You are about to open your own business-building workspace: eight tools, a plan that
        matches your situation, and a dashboard that only ever shows numbers you recorded
        yourself.
      </motion.p>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
      >
        <Button
          type="button"
          className="pressable-lift w-full rounded-lg sm:w-auto"
          onClick={onStart}
        >
          Enter your workspace
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
        </Button>
        <button
          type="button"
          onClick={onSkip}
          className="link-wipe text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Skip for now — I will do this later
        </button>
      </motion.div>
    </section>
  );
}

function IntroStep({
  beat,
  setBeat,
  onSkipStep,
}: {
  beat: number;
  setBeat: (value: number) => void;
  onSkipStep: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const current = INTRO_BEATS[beat];

  return (
    <section className="mx-auto max-w-2xl">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.title}
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl border border-ice/20 bg-ice/[0.06] p-6 sm:p-8"
        >
          <p className="text-xs font-medium tracking-[0.22em] text-ice-700/80">
            {current.kicker.toUpperCase()}
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            {current.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {current.body}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {INTRO_BEATS.map((item, index) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setBeat(index)}
              aria-label={`Show: ${item.title}`}
              aria-pressed={index === beat}
              className={`h-1.5 rounded-full transition-all ${
                index === beat ? "w-10 bg-ice" : "w-4 bg-ice-200 hover:bg-ice-300"
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" className="rounded-lg" onClick={onSkipStep}>
            Skip the intro
          </Button>
          <Button
            type="button"
            className="pressable-lift rounded-lg"
            onClick={() => setBeat((beat + 1) % INTRO_BEATS.length)}
          >
            {beat === INTRO_BEATS.length - 1 ? "Continue" : "Next"}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>
    </section>
  );
}

function ProfileStep({
  founderName,
  setFounderName,
  founderFocus,
  setFounderFocus,
}: {
  founderName: string;
  setFounderName: (value: string) => void;
  founderFocus: string;
  setFounderFocus: (value: string) => void;
}) {
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Your founder profile</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Two lines. They shape the wording of everything the AI writes for you.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="founderName">What are you building?</Label>
        <Input
          id="founderName"
          value={founderName}
          onChange={(event) => setFounderName(event.target.value)}
          placeholder="Zestful Kitchen — weekly meal kits for busy parents"
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="founderFocus">What are you good at?</Label>
        <Input
          id="founderFocus"
          value={founderFocus}
          onChange={(event) => setFounderFocus(event.target.value)}
          placeholder="Home cooking, short-form video, teaching"
          autoComplete="off"
        />
        <p className="text-xs text-muted-foreground">
          Saved to your account. You can change it any time.
        </p>
      </div>
    </section>
  );
}

function GoalsStep({
  goal,
  setGoal,
  monthlyGoal,
  setMonthlyGoal,
}: {
  goal: OnboardingGoal | null;
  setGoal: (value: OnboardingGoal) => void;
  monthlyGoal: string;
  setMonthlyGoal: (value: string) => void;
}) {
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">What are you here to do?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This decides what we point you at first. Nothing is locked.
        </p>
      </div>
      <OptionGrid
        options={GOALS}
        value={goal}
        onSelect={(value) => setGoal(value as OnboardingGoal)}
      />
      <div className="space-y-2">
        <Label htmlFor="onboarding-goal">Monthly revenue target (optional, in rupees)</Label>
        <Input
          id="onboarding-goal"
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
    </section>
  );
}

function ExperienceStep({
  stage,
  setStage,
}: {
  stage: OnboardingStage | null;
  setStage: React.Dispatch<React.SetStateAction<OnboardingStage | null>>;
}) {
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Where are you today?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          No judgement, and entirely optional. It only changes what we suggest first.
        </p>
      </div>
      <OptionGrid
        options={STAGES}
        value={stage}
        onSelect={(value) =>
          setStage((current) => (current === value ? null : (value as OnboardingStage)))
        }
      />
      <p className="text-xs text-muted-foreground">
        Skipping this is fine — press Continue without choosing.
      </p>
    </section>
  );
}

function SummaryStep({
  firstName,
  ventureName,
  founderFocus,
  goal,
  focus,
  monthlyGoal,
  setFocus,
}: {
  firstName: string;
  ventureName: string;
  founderFocus: string;
  goal: OnboardingGoal | null;
  focus: OnboardingFocus | null;
  monthlyGoal: number;
  setFocus: (value: OnboardingFocus) => void;
}) {
  const goalLabel = GOALS.find((item) => item.value === goal)?.label;

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">
          {firstName}, here is your workspace
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We saved everything to your account. You can change any of it later.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-ice/25 bg-ice/[0.07] p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Building
          </p>
          <p className="mt-1.5 text-sm font-medium">{ventureName}</p>
          {founderFocus ? (
            <p className="mt-1 text-xs text-muted-foreground">{founderFocus}</p>
          ) : null}
        </div>
        <div className="rounded-xl border border-border bg-card/60 p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Main goal
          </p>
          <p className="mt-1.5 text-sm font-medium">{goalLabel ?? "Not set yet"}</p>
          {monthlyGoal > 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Target ₹{monthlyGoal.toLocaleString("en-IN")} a month
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium">What should we build first?</p>
        <OptionGrid
          options={FOCUSES}
          value={focus}
          onSelect={(value) => setFocus(value as OnboardingFocus)}
        />
      </div>
    </section>
  );
}

function ReturningPanel({
  firstName,
  goal,
  stage,
  focus,
  founderName,
  monthlyGoal,
  onOpenDashboard,
  onReplayTour,
  onEdit,
}: {
  firstName: string;
  goal: OnboardingGoal | null;
  stage: OnboardingStage | null;
  focus: OnboardingFocus | null;
  founderName: string;
  monthlyGoal: number;
  onOpenDashboard: () => void;
  onReplayTour: () => void;
  onEdit: () => void;
}) {
  const goalLabel = GOALS.find((item) => item.value === goal)?.label;
  const stageLabel = STAGES.find((item) => item.value === stage)?.label;
  const focusLabel = FOCUSES.find((item) => item.value === focus)?.label;

  return (
    <div className="ob-shell relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl">
      <div className="ob-aurora" aria-hidden />
      <div className="relative px-4 py-8 sm:px-8 sm:py-12">
        <p className="text-xs font-medium tracking-[0.3em] text-ice-700/80">
          YOUR WORKSPACE
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Your setup is saved to your account. Open the dashboard to keep working, replay the
          walkthrough, or change what you told us.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card/60 p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Building
            </p>
            <p className="mt-1.5 text-sm font-medium">
              {founderName.trim() || "Not set"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Goal
            </p>
            <p className="mt-1.5 text-sm font-medium">{goalLabel ?? "Not set"}</p>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              First focus
            </p>
            <p className="mt-1.5 text-sm font-medium">{focusLabel ?? "Not set"}</p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {stageLabel ? `Experience level: ${stageLabel}. ` : ""}
          {monthlyGoal > 0
            ? `Monthly target ₹${monthlyGoal.toLocaleString("en-IN")}.`
            : "No monthly target set."}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            className="pressable-lift rounded-lg"
            onClick={onOpenDashboard}
          >
            Open my dashboard
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
          </Button>
          <Button type="button" variant="outline" className="rounded-lg" onClick={onReplayTour}>
            Replay the walkthrough
          </Button>
          <Button type="button" variant="ghost" className="rounded-lg" onClick={onEdit}>
            Update my preferences
          </Button>
        </div>
      </div>
    </div>
  );
}

type Option = {
  value: string;
  label: string;
  detail: string;
  icon: LucideIcon;
};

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
            className={`tool-card group flex min-h-[92px] items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
              selected
                ? "border-ice/50 bg-ice/10"
                : "border-border bg-card/50 hover:border-ice/30 hover:bg-accent"
            }`}
          >
            <span
              className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors ${
                selected ? "bg-ice/20 text-ice-800" : "bg-ice-50 text-muted-foreground"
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
