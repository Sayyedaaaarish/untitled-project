"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Loader2,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import { formatCompactInr, formatInr } from "@/lib/format";
import { useSession } from "@/lib/auth-client";
import { UsageMeter } from "@/components/usage-meter";

type Projection = {
  id: string;
  type: "revenue" | "expense";
  category: string;
  amount: number;
  month: string;
};

type Target = {
  month: string;
  revenueTarget: number;
  profitTarget: number;
};

type Finance = {
  month: string;
  actual: {
    revenue: number;
    expenses: number;
    profit: number;
    count: number;
    byCategory: { category: string; revenue: number; expenses: number }[];
  };
  projection: {
    revenue: number;
    expenses: number;
    profit: number;
    byCategory: { category: string; revenue: number; expenses: number }[];
  };
  series: { month: string; revenue: number; expenses: number; profit: number }[];
  transactions: {
    id: string;
    type: "revenue" | "expense";
    category: string;
    amount: number;
    note: string | null;
    occurredOn: string;
  }[];
};

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

export function WealthDashboard() {
  const { data: session, isPending: sessionPending } = useSession();
  const [finance, setFinance] = useState<Finance | null>(null);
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
  const [targets, setTargets] = useState<Target | null>(null);
  const [projectionOpen, setProjectionOpen] = useState(false);
  const [projectionType, setProjectionType] = useState<"revenue" | "expense">("revenue");
  const [projectionCategory, setProjectionCategory] = useState("");
  const [projectionAmount, setProjectionAmount] = useState("");
  const [projectionError, setProjectionError] = useState<string | null>(null);
  const [savingProjection, setSavingProjection] = useState(false);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const { data, error: apiError } = await getJson<Finance>(
        `/api/finance?month=${month}`,
      );
      const [projectionRes, targetRes] = await Promise.all([
        getJson<{ projections: Projection[] }>(`/api/finance/projections?month=${month}`),
        getJson<{ targets: Target[] }>(`/api/finance/targets?month=${month}`),
      ]);
      setLoading(false);
      setRefreshing(false);
      if (apiError) {
        setError(apiError);
        return;
      }
      setFinance(data ?? null);
      setProjections(projectionRes.data?.projections ?? []);
      setTargets(targetRes.data?.targets?.[0] ?? null);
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
        <div className="grid gap-3 sm:grid-cols-4">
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
  const chartData = (finance?.series ?? []).map((s) => ({
    ...s,
    label: monthLabel(s.month),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Wealth Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Actuals come from entries you record. Projections are what you expect — the two
            are never mixed.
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
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <UsageMeter />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Revenue (actual)"
          value={formatInr(actual?.revenue ?? 0)}
          icon={ArrowUpRight}
          tone="positive"
          hint={actual?.count ? "From your recorded entries" : "No entries recorded yet"}
        />
        <MetricCard
          label="Expenses (actual)"
          value={formatInr(actual?.expenses ?? 0)}
          icon={ArrowDownRight}
          tone="negative"
          hint={actual?.count ? "From your recorded entries" : "No entries recorded yet"}
        />
        <MetricCard
          label="Profit (actual)"
          value={formatInr(actual?.profit ?? 0)}
          icon={TrendingUp}
          tone={actual && actual.profit >= 0 ? "positive" : "negative"}
          hint={actual?.count ? "Revenue minus expenses" : "No entries recorded yet"}
        />
        <MetricCard
          label="Revenue (projection)"
          value={projections.length ? formatInr(projection?.revenue ?? 0) : "Not set"}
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
        <Card className="surface">
          <CardHeader>
            <CardTitle className="text-base">Actual revenue, last 6 months</CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.every((d) => d.revenue === 0 && d.expenses === 0) ? (
              <EmptyChartState onAdd={() => setEntryOpen(true)} />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="rgba(255,255,255,0.4)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="rgba(255,255,255,0.4)"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={48}
                      tickFormatter={(v: number) => formatCompactInr(v)}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "oklch(0.19 0 0)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      formatter={(value, name) => [formatInr(Number(value)), String(name)]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#34d399"
                      strokeWidth={2}
                      fill="url(#rev)"
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#94a3b8"
                      strokeWidth={1.5}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="surface">
          <CardHeader>
            <CardTitle className="text-base">Monthly target</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={saveTarget} className="space-y-3">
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
              <Button type="submit" className="w-full rounded-lg" disabled={savingTarget}>
                {savingTarget ? "Saving…" : "Save target"}
              </Button>
              {targetSaved ? (
                <p className="text-xs text-emerald-200">{targetSaved}</p>
              ) : null}
            </form>
            {actual ? (
              <div className="rounded-lg border border-border bg-background/50 p-3 text-sm">
                <p className="text-muted-foreground">
                  Actual revenue this month:{" "}
                  <span className="text-foreground">{formatInr(actual.revenue)}</span>
                </p>
                <p className="mt-1 text-muted-foreground">
                  Actual profit this month:{" "}
                  <span className="text-foreground">{formatInr(actual.profit)}</span>
                </p>
                {targets && targets.revenueTarget > 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Against a target of {formatInr(targets.revenueTarget)} revenue and{" "}
                    {formatInr(targets.profitTarget)} profit.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Add a target above to see progress against it.
                  </p>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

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
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
  hint,
}: {
  label: string;
  value: string;
  icon: typeof ArrowUpRight;
  tone: "positive" | "negative" | "muted";
  hint?: string;
}) {
  return (
    <div className="surface p-4">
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
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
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
