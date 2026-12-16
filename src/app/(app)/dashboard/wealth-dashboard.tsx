"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getJson, postJson } from "@/lib/client-api";
import { formatInr } from "@/lib/format";
import { useSession } from "@/lib/auth-client";
import { UsageMeter } from "@/components/usage-meter";
import { Reveal } from "@/components/reveal";
import { CountUp } from "@/components/dashboard/count-up";
import { ProgressBar, ProgressRing } from "@/components/dashboard/progress";
import { CashFlowChart, MonthlyPerformanceChart } from "@/components/dashboard/finance-charts";
import {
  ActivityFeed,
  GrowthTimeline,
  InsightsPanel,
  MonthlyPerformance,
} from "@/components/dashboard/panels";
import type {
  Finance,
  FinanceInsights,
  Projection,
  Target as TargetRow,
} from "@/lib/finance-types";

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function MiniSparkline({
  points,
  tone = "emerald",
}: {
  points: number[];
  tone?: "emerald" | "silver";
}) {
  if (points.length < 2) return null;
  const max = Math.max(1, ...points);
  const step = 100 / (points.length - 1);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${i * step},${34 - (p / max) * 30}`)
    .join(" ");
  const stroke = tone === "emerald" ? "#34d399" : "#cbd5e1";
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
      <path
        d={`${path} L100,36 L0,36 Z`}
        fill={tone === "emerald" ? "rgba(52,211,153,0.14)" : "rgba(203,213,225,0.10)"}
      />
      <path d={path} fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" />
    </svg>
  );
}

export function WealthDashboard() {
  const { data: session, isPending: sessionPending } = useSession();
  const [finance, setFinance] = useState<Finance | null>(null);
  const [insights, setInsights] = useState<FinanceInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [targetRevenue, setTargetRevenue] = useState("");
  const [targetProfit, setTargetProfit] = useState("");
  const [targetSaved, setTargetSaved] = useState<string | null>(null);
  const [savingTarget, setSavingTarget] = useState(false);

  const [entryOpen, setEntryOpen] = useState(false);
  const [entryType, setEntryType] = useState<"revenue" | "expense">("revenue");
  const [entryCategory, setEntryCategory] = useState("");
  const [entryAmount, setEntryAmount] = useState("");
  const [entryNote, setEntryNote] = useState("");
  const [entryError, setEntryError] = useState<string | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);

  const [projections, setProjections] = useState<Projection[]>([]);
  const [targets, setTargets] = useState<TargetRow | null>(null);
  const [projectionOpen, setProjectionOpen] = useState(false);
  const [projectionType, setProjectionType] = useState<"revenue" | "expense">("revenue");
  const [projectionCategory, setProjectionCategory] = useState("");
  const [projectionAmount, setProjectionAmount] = useState("");
  const [projectionError, setProjectionError] = useState<string | null>(null);
  const [savingProjection, setSavingProjection] = useState(false);

  const [aiPending, setAiPending] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const [financeRes, projectionRes, targetRes, insightRes] = await Promise.all([
        getJson<Finance>(`/api/finance?month=${month}`),
        getJson<{ projections: Projection[] }>(`/api/finance/projections?month=${month}`),
        getJson<{ targets: TargetRow[] }>(`/api/finance/targets?month=${month}`),
        getJson<FinanceInsights>("/api/finance/insights"),
      ]);
      setLoading(false);
      setRefreshing(false);
      if (financeRes.error) {
        setError(financeRes.error);
        return;
      }
      setFinance(financeRes.data ?? null);
      setProjections(projectionRes.data?.projections ?? []);
      setTargets(targetRes.data?.targets?.[0] ?? null);
      if (insightRes.data) setInsights(insightRes.data);
    },
    [month],
  );

  useEffect(() => {
    if (sessionPending) return;
    if (!session?.user) {
      setLoading(false);
      return;
    }
    load();
  }, [load, session, sessionPending]);

  useEffect(() => {
    if (!targets) return;
    setTargetRevenue(targets.revenueTarget ? String(targets.revenueTarget / 100) : "");
    setTargetProfit(targets.profitTarget ? String(targets.profitTarget / 100) : "");
  }, [targets]);

  const askAi = useCallback(async () => {
    setAiPending(true);
    setAiError(null);
    try {
      const res = await fetch("/api/finance/insights?ai=1", { cache: "no-store" });
      const payload = (await res.json()) as FinanceInsights & { error?: string };
      if (!res.ok) {
        setAiError(payload?.error ?? "The AI could not add its read. Try again shortly.");
        return;
      }
      if (payload.aiStatus === "unavailable") {
        setAiError(
          "The AI provider is not answering right now, so your computed insights are shown instead. Try again in a moment.",
        );
      }
      setInsights((current) =>
        current
          ? {
              ...current,
              insights: payload.insights ?? current.insights,
              source: payload.source ?? current.source,
              aiStatus: payload.aiStatus ?? current.aiStatus,
            }
          : current,
      );
    } catch {
      setAiError("The AI could not be reached. Your computed insights are still below.");
    } finally {
      setAiPending(false);
    }
  }, []);

  async function saveTarget(event: React.FormEvent) {
    event.preventDefault();
    setSavingTarget(true);
    setTargetSaved(null);
    const { error: apiError } = await postJson("/api/finance/targets", {
      month,
      revenueTarget: Math.round(Number(targetRevenue || 0) * 100),
      profitTarget: Math.round(Number(targetProfit || 0) * 100),
    });
    setSavingTarget(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setTargetSaved("Target saved for this month.");
    load(true);
  }

  async function addEntry(event: React.FormEvent) {
    event.preventDefault();
    setEntryError(null);
    const amount = Number(entryAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setEntryError("Enter an amount greater than zero.");
      return;
    }
    if (!entryCategory.trim()) {
      setEntryError("Add a category so you can group this later.");
      return;
    }
    setSavingEntry(true);
    const { error: apiError } = await postJson("/api/finance", {
      type: entryType,
      category: entryCategory.trim(),
      amount: Math.round(amount * 100),
      note: entryNote.trim(),
    });
    setSavingEntry(false);
    if (apiError) {
      setEntryError(apiError);
      return;
    }
    setEntryOpen(false);
    setEntryCategory("");
    setEntryAmount("");
    setEntryNote("");
    load(true);
  }

  async function addProjection(event: React.FormEvent) {
    event.preventDefault();
    setProjectionError(null);
    const amount = Number(projectionAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setProjectionError("Enter an amount greater than zero.");
      return;
    }
    if (!projectionCategory.trim()) {
      setProjectionError("Add a category so you can group this later.");
      return;
    }
    setSavingProjection(true);
    const { error: apiError } = await postJson("/api/finance/projections", {
      type: projectionType,
      category: projectionCategory.trim(),
      amount: Math.round(amount * 100),
      month,
    });
    setSavingProjection(false);
    if (apiError) {
      setProjectionError(apiError);
      return;
    }
    setProjectionOpen(false);
    setProjectionCategory("");
    setProjectionAmount("");
    load(true);
  }

  const history = useMemo(() => insights?.history ?? [], [insights]);
  /** Months that actually have entries — empty months are left out of the charts. */
  const chartHistory = useMemo(
    () => history.filter((point) => point.count > 0),
    [history],
  );
  const currentMonthPoint = useMemo(
    () => history.find((point) => point.month === month) ?? null,
    [history, month],
  );
  const previousPoint = useMemo(() => {
    const earlier = history.filter((point) => point.month < month && point.count > 0);
    return earlier.at(-1) ?? null;
  }, [history, month]);

  const revenueDelta = useMemo(() => {
    if (!currentMonthPoint || !previousPoint || previousPoint.revenue <= 0) return null;
    return {
      percent: ((currentMonthPoint.revenue - previousPoint.revenue) / previousPoint.revenue) * 100,
      base: previousPoint,
    };
  }, [currentMonthPoint, previousPoint]);

  const revenueProgress = useMemo(() => {
    if (!targets || targets.revenueTarget <= 0) return null;
    return Math.min(100, ((finance?.actual.revenue ?? 0) / targets.revenueTarget) * 100);
  }, [targets, finance]);

  const profitProgress = useMemo(() => {
    if (!targets || targets.profitTarget <= 0) return null;
    return Math.min(100, ((finance?.actual.profit ?? 0) / targets.profitTarget) * 100);
  }, [targets, finance]);

  if (sessionPending) {
    return (
      <div className="space-y-4">
        <div className="shimmer h-9 w-64 rounded-lg" />
        <div className="shimmer h-32 w-full rounded-xl" />
        <div className="shimmer h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Your dashboard needs an account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Sign in to record real revenue and expenses, set monthly targets and watch your
            business grow. Everything here comes from entries you make — WEALTHOS never
            invents your numbers.
          </p>
          <Button asChild className="rounded-lg">
            <Link href="/auth/sign-in?redirectTo=/dashboard">Sign in to open your dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="shimmer h-9 w-64 rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="shimmer h-28 rounded-xl" />
          ))}
        </div>
        <div className="shimmer h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (error && !finance) {
    return (
      <Card className="surface">
        <CardContent className="space-y-3 pt-6">
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
          <Button variant="outline" className="rounded-lg" onClick={() => load()}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const actual = finance?.actual;
  const projection = finance?.projection;
  const hasRecords = (insights?.totals.count ?? 0) > 0;

  return (
    <div className="space-y-6">
      <Reveal className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald/30 bg-emerald/10 text-emerald-200">
              <BrainCircuit className="h-4.5 w-4.5" aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight glow-heading">
                Business Command Center
              </h1>
              <p className="text-sm text-muted-foreground">
                Every figure below comes from entries you recorded. Actuals and projections are
                never mixed.
              </p>
            </div>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald shadow-[0_0_8px_oklch(0.72_0.17_163/0.9)]" aria-hidden />
              Live · {insights?.totals.count ?? 0} entries
            </span>
            <span>
              {insights?.totals.monthsActive ?? 0} month
              {(insights?.totals.monthsActive ?? 0) === 1 ? "" : "s"} on record
            </span>
            {insights?.totals.lastEntryOn ? (
              <span>
                Last entry{" "}
                {new Date(insights.totals.lastEntryOn).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Month"
            className="w-40"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={() => load(true)}
            disabled={refreshing}
            aria-label="Refresh dashboard"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden />
          </Button>
          <Dialog open={entryOpen} onOpenChange={setEntryOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-lg">
                <Plus className="mr-2 h-4 w-4" aria-hidden />
                Record entry
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={addEntry}>
                <DialogHeader>
                  <DialogTitle>Record money that moved</DialogTitle>
                  <DialogDescription>
                    This becomes an actual figure in your dashboard.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="entryType">Type</Label>
                    <Tabs
                      value={entryType}
                      onValueChange={(v) => setEntryType(v as "revenue" | "expense")}
                    >
                      <TabsList>
                        <TabsTrigger value="revenue">Revenue</TabsTrigger>
                        <TabsTrigger value="expense">Expense</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="entryCategory">Category</Label>
                    <Input
                      id="entryCategory"
                      placeholder="Product sales, ads, software"
                      value={entryCategory}
                      onChange={(e) => setEntryCategory(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="entryAmount">Amount (₹)</Label>
                    <Input
                      id="entryAmount"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="1"
                      placeholder="2500"
                      value={entryAmount}
                      onChange={(e) => setEntryAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="entryNote">Note (optional)</Label>
                    <Input
                      id="entryNote"
                      placeholder="First sale — course"
                      value={entryNote}
                      onChange={(e) => setEntryNote(e.target.value)}
                    />
                  </div>
                  {entryError ? (
                    <p role="alert" className="text-sm text-destructive">
                      {entryError}
                    </p>
                  ) : null}
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={savingEntry} className="rounded-lg">
                    {savingEntry ? "Saving…" : "Save entry"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </Reveal>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <UsageMeter />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label={`Revenue · ${monthLabel(month)}`}
          value={actual?.revenue ?? 0}
          icon={ArrowUpRight}
          tone="positive"
          spark={history.map((point) => point.revenue)}
          delta={
            revenueDelta
              ? {
                  percent: revenueDelta.percent,
                  label: `vs ${monthLabel(revenueDelta.base.month)}`,
                }
              : null
          }
          hint={actual?.count ? `${actual.count} entries this month` : "No entries recorded yet"}
        />
        <MetricCard
          label={`Expenses · ${monthLabel(month)}`}
          value={actual?.expenses ?? 0}
          icon={ArrowDownRight}
          tone="negative"
          spark={history.map((point) => point.expenses)}
          sparkTone="silver"
          hint={actual?.count ? `${actual.count} entries this month` : "No entries recorded yet"}
        />
        <MetricCard
          label={`Profit · ${monthLabel(month)}`}
          value={actual?.profit ?? 0}
          icon={TrendingUp}
          tone={actual && actual.profit >= 0 ? "positive" : "negative"}
          spark={history.map((point) => point.profit)}
          hint={actual?.count ? "Revenue minus expenses" : "No entries recorded yet"}
        />
        <MetricCard
          label="Projection"
          value={projections.length ? (projection?.revenue ?? 0) : null}
          icon={Target}
          tone="muted"
          hint={
            projections.length
              ? "What you expect — not actual money"
              : "Add a projection to compare it with actuals"
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <Card className="surface panel-glow h-full">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Cash flow</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Revenue, expenses and profit across every month you have recorded.
                  </p>
                </div>
                <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">
                  {monthLabel(month)}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {hasRecords ? (
                <CashFlowChart data={chartHistory} />
              ) : (
                <EmptyChartState onAdd={() => setEntryOpen(true)} />
              )}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="surface h-full">
            <CardHeader>
              <CardTitle className="text-base">Target progress</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                How this month is tracking against the target you set.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-4">
                <ProgressRing
                  value={revenueProgress ?? 0}
                  tone={revenueProgress !== null && revenueProgress >= 100 ? "emerald" : "silver"}
                >
                  <span className="text-sm font-semibold tabular-nums">
                    {revenueProgress === null ? "—" : `${Math.round(revenueProgress)}%`}
                  </span>
                  <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Revenue
                  </span>
                </ProgressRing>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-sm">
                    <CountUp
                      value={actual?.revenue ?? 0}
                      format={(v) => formatInr(v)}
                      className="tabular-nums text-foreground"
                    />{" "}
                    <span className="text-xs text-muted-foreground">of target</span>
                  </p>
                  <ProgressBar
                    value={revenueProgress ?? 0}
                    label="Revenue target progress"
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    {targets && targets.revenueTarget > 0
                      ? `Target ${formatInr(targets.revenueTarget)}`
                      : "Set a revenue target to track this"}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Profit target</span>
                  <span className="tabular-nums text-foreground">
                    {targets && targets.profitTarget > 0
                      ? `${formatInr(actual?.profit ?? 0)} / ${formatInr(targets.profitTarget)}`
                      : "Not set"}
                  </span>
                </div>
                <ProgressBar
                  value={profitProgress ?? 0}
                  tone={profitProgress !== null && profitProgress >= 100 ? "emerald" : "silver"}
                  label="Profit target progress"
                />
              </div>

              <form onSubmit={saveTarget} className="space-y-3 border-t border-border pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="targetRevenue">Revenue target (₹)</Label>
                    <Input
                      id="targetRevenue"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      placeholder="100000"
                      value={targetRevenue}
                      onChange={(e) => setTargetRevenue(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="targetProfit">Profit target (₹)</Label>
                    <Input
                      id="targetProfit"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      placeholder="60000"
                      value={targetProfit}
                      onChange={(e) => setTargetProfit(e.target.value)}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full rounded-lg" disabled={savingTarget}>
                  {savingTarget ? "Saving…" : "Save target"}
                </Button>
                {targetSaved ? (
                  <p className="text-xs text-emerald-200">{targetSaved}</p>
                ) : null}
              </form>
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <Card className="surface h-full">
            <CardHeader>
              <CardTitle className="text-base">AI business insights</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Observations calculated from your recorded entries — no estimated or sample
                numbers.
              </p>
            </CardHeader>
            <CardContent>
              {insights ? (
                <InsightsPanel
                  insights={insights.insights}
                  source={insights.source}
                  onAskAi={askAi}
                  aiPending={aiPending}
                  aiError={aiError}
                />
              ) : (
                <div className="shimmer h-32 rounded-xl" />
              )}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="surface h-full">
            <CardHeader>
              <CardTitle className="text-base">Business growth timeline</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Milestones taken from the dates on your entries.
              </p>
            </CardHeader>
            <CardContent>
              <GrowthTimeline items={insights?.timeline ?? []} />
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <Card className="surface h-full">
            <CardHeader>
              <CardTitle className="text-base">Monthly performance</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Revenue and costs per month, with profit tracked across them.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {hasRecords ? (
                <>
                  <MonthlyPerformanceChart data={chartHistory} />
                  <MonthlyPerformance history={history} />
                </>
              ) : (
                <EmptyChartState onAdd={() => setEntryOpen(true)} />
              )}
            </CardContent>
          </Card>
        </Reveal>

        <Reveal delay={80}>
          <Card className="surface h-full">
            <CardHeader>
              <CardTitle className="text-base">Recent activity</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Your latest entries across every month.
              </p>
            </CardHeader>
            <CardContent>
              <ActivityFeed items={insights?.activity ?? []} />
            </CardContent>
          </Card>
        </Reveal>
      </div>

      <Reveal>
        <Card className="surface">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Projections for this month</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  What you expect to earn and spend. These are estimates you set — they are never
                  counted as actual money.
                </p>
              </div>
              <Dialog open={projectionOpen} onOpenChange={setProjectionOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="rounded-lg">
                    <Plus className="mr-2 h-4 w-4" aria-hidden />
                    Add projection
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <form onSubmit={addProjection}>
                    <DialogHeader>
                      <DialogTitle>Add a projection</DialogTitle>
                      <DialogDescription>
                        A forward-looking estimate for {month}, kept separate from actuals.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="projectionType">Type</Label>
                        <Tabs
                          value={projectionType}
                          onValueChange={(v) => setProjectionType(v as "revenue" | "expense")}
                        >
                          <TabsList>
                            <TabsTrigger value="revenue">Expected revenue</TabsTrigger>
                            <TabsTrigger value="expense">Expected expense</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="projectionCategory">Category</Label>
                        <Input
                          id="projectionCategory"
                          placeholder="Course sales, software, ads"
                          value={projectionCategory}
                          onChange={(e) => setProjectionCategory(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="projectionAmount">Amount (₹)</Label>
                        <Input
                          id="projectionAmount"
                          type="number"
                          inputMode="decimal"
                          min="1"
                          step="1"
                          placeholder="25000"
                          value={projectionAmount}
                          onChange={(e) => setProjectionAmount(e.target.value)}
                          required
                        />
                      </div>
                      {projectionError ? (
                        <p role="alert" className="text-sm text-destructive">
                          {projectionError}
                        </p>
                      ) : null}
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={savingProjection} className="rounded-lg">
                        {savingProjection ? "Saving…" : "Save projection"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {!projections.length ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                <p className="text-sm font-medium">No projections set</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                  Add what you expect this month, then compare it with what you actually record.
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-border">
                  {projections.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.category}</p>
                        <p className="text-xs text-muted-foreground">Projection — estimate only</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className={
                            p.type === "revenue"
                              ? "border-emerald/40 text-emerald-200"
                              : "border-silver/30 text-silver"
                          }
                        >
                          {p.type === "revenue" ? "expected revenue" : "expected expense"}
                        </Badge>
                        <span className="tabular-nums text-sm text-muted-foreground">
                          {p.type === "revenue" ? "+" : "−"}
                          {formatInr(p.amount)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-border bg-background/50 p-3 text-sm">
                    <p className="text-xs text-muted-foreground">Projected revenue</p>
                    <p className="mt-1 font-medium tabular-nums">
                      {formatInr(projection?.revenue ?? 0)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/50 p-3 text-sm">
                    <p className="text-xs text-muted-foreground">Projected expenses</p>
                    <p className="mt-1 font-medium tabular-nums">
                      {formatInr(projection?.expenses ?? 0)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/50 p-3 text-sm">
                    <p className="text-xs text-muted-foreground">Projected profit</p>
                    <p className="mt-1 font-medium tabular-nums">
                      {formatInr(projection?.profit ?? 0)}
                    </p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Reveal>

      <Reveal>
        <Card className="surface">
          <CardHeader>
            <CardTitle className="text-base">Entries this month</CardTitle>
          </CardHeader>
          <CardContent>
            {!finance?.transactions.length ? (
              <EmptyState onAdd={() => setEntryOpen(true)} />
            ) : (
              <ul className="divide-y divide-border">
                {finance.transactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.category}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(t.occurredOn).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                        {t.note ? ` · ${t.note}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant="outline"
                        className={
                          t.type === "revenue"
                            ? "border-emerald/40 text-emerald-200"
                            : "border-silver/30 text-silver"
                        }
                      >
                        {t.type}
                      </Badge>
                      <span
                        className={`tabular-nums text-sm ${
                          t.type === "revenue" ? "text-emerald-200" : "text-foreground"
                        }`}
                      >
                        {t.type === "revenue" ? "+" : "−"}
                        {formatInr(t.amount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
  hint,
  spark,
  sparkTone = "emerald",
  delta,
}: {
  label: string;
  value: number | null;
  icon: typeof ArrowUpRight;
  tone: "positive" | "negative" | "muted";
  hint?: string;
  spark?: number[];
  sparkTone?: "emerald" | "silver";
  delta?: { percent: number; label: string } | null;
}) {
  return (
    <div className="surface group relative overflow-hidden p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-[0_22px_50px_-28px_rgba(0,0,0,0.95)]">
      <span
        className="pointer-events-none absolute -top-16 -right-10 h-32 w-32 rounded-full bg-emerald/12 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
        aria-hidden
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        <Icon
          className={`h-4 w-4 ${
            tone === "positive"
              ? "text-emerald-300"
              : tone === "negative"
                ? "text-silver"
                : "text-muted-foreground"
          }`}
          aria-hidden
        />
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">
        {value === null ? (
          "Not set"
        ) : (
          <CountUp value={value} format={(v) => formatInr(v)} />
        )}
      </p>
      {delta ? (
        <p
          className={`mt-1 inline-flex items-center gap-1 text-xs tabular-nums ${
            delta.percent >= 0 ? "text-emerald-300" : "text-silver"
          }`}
        >
          {delta.percent >= 0 ? "+" : ""}
          {Math.round(delta.percent)}% <span className="text-muted-foreground">{delta.label}</span>
        </p>
      ) : null}
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      {spark && spark.length > 1 ? (
        <div className="mt-2">
          <MiniSparkline points={spark} tone={sparkTone} />
        </div>
      ) : null}
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
      <p className="text-sm font-medium">No entries yet</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        Record your first payment received or cost paid. Your dashboard fills in from real
        entries only.
      </p>
      <Button variant="outline" className="mt-4 rounded-lg" onClick={onAdd}>
        <Plus className="mr-2 h-4 w-4" aria-hidden />
        Record an entry
      </Button>
    </div>
  );
}

function EmptyChartState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border text-center">
      <p className="text-sm font-medium">Nothing to chart yet</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">
        Your chart appears after you record entries in two or more months.
      </p>
      <Button variant="outline" className="mt-4 rounded-lg" onClick={onAdd}>
        <Plus className="mr-2 h-4 w-4" aria-hidden />
        Record an entry
      </Button>
    </div>
  );
}
