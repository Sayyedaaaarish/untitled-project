"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { formatInr } from "@/lib/format";
import type { ActivityItem, HistoryPoint, Insight, TimelineItem } from "@/lib/finance-types";
import { CountUp } from "./count-up";

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const TIMELINE_ICONS: Record<string, typeof Sparkles> = {
  start: Sparkles,
  revenue: ArrowUpRight,
  growth: TrendingUp,
  profit: Target,
  peak: TrendingUp,
  latest: ArrowDownRight,
};

export function GrowthTimeline({ items }: { items: TimelineItem[] }) {
  if (!items.length) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
        Your timeline starts with your first recorded entry.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 pl-6">
      <span
        className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-emerald/60 via-white/10 to-transparent"
        aria-hidden
      />
      {items.map((item, index) => {
        const Icon = TIMELINE_ICONS[item.kind] ?? Sparkles;
        const isLatest = index === items.length - 1;
        return (
          <li key={item.id} className="relative animate-rise" style={{ animationDelay: `${index * 70}ms` }}>
            <span
              className={`absolute -left-6 top-1 flex h-[15px] w-[15px] items-center justify-center rounded-full border ${
                isLatest
                  ? "border-emerald/70 bg-emerald/25 shadow-[0_0_14px_oklch(0.72_0.17_163/0.6)]"
                  : "border-white/20 bg-[oklch(0.2_0.01_160)]"
              }`}
              aria-hidden
            >
              <Icon className="h-2 w-2 text-emerald-200" />
            </span>
            <p className="text-sm font-medium text-foreground">{item.label}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
            <p className="mt-1 text-[11px] tracking-wide text-muted-foreground/70 uppercase">
              {dayLabel(item.date)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (!items.length) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
        No activity yet. Recorded entries appear here as you add them.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/70">
      {items.map((item, index) => {
        const isRevenue = item.type === "revenue";
        return (
          <li
            key={item.id}
            className="group flex items-center justify-between gap-3 py-2.5 transition-colors duration-300 hover:bg-white/[0.03]"
            style={{ animationDelay: `${index * 45}ms` }}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-transform duration-300 group-hover:scale-105 ${
                  isRevenue
                    ? "border-emerald/35 bg-emerald/10 text-emerald-200"
                    : "border-white/12 bg-white/5 text-silver"
                }`}
                aria-hidden
              >
                {isRevenue ? (
                  <ArrowUpRight className="h-4 w-4" />
                ) : (
                  <ArrowDownRight className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.category}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {dayLabel(item.occurredOn)}
                  {item.note ? ` · ${item.note}` : ""}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 tabular-nums text-sm ${
                isRevenue ? "text-emerald-200" : "text-foreground"
              }`}
            >
              {isRevenue ? "+" : "−"}
              {formatInr(item.amount)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function MonthlyPerformance({ history }: { history: HistoryPoint[] }) {
  const active = history.filter((month) => month.count > 0);
  if (!active.length) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
        Monthly performance appears once you record entries in a month.
      </p>
    );
  }

  const max = Math.max(1, ...active.map((m) => Math.max(m.revenue, m.expenses)));

  return (
    <ul className="space-y-3">
      {active
        .slice()
        .reverse()
        .map((month, index) => {
          const revenueWidth = (month.revenue / max) * 100;
          const expenseWidth = (month.expenses / max) * 100;
          return (
            <li
              key={month.month}
              className="animate-rise rounded-lg border border-border/70 bg-white/[0.02] p-3 transition-all duration-300 hover:border-emerald/30 hover:bg-white/[0.045]"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{month.label}</p>
                <p
                  className={`text-sm tabular-nums ${
                    month.profit >= 0 ? "text-emerald-200" : "text-silver"
                  }`}
                >
                  {month.profit >= 0 ? "+" : "−"}
                  {formatInr(Math.abs(month.profit))}
                </p>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-[10px] tracking-wide text-muted-foreground uppercase">
                    Revenue
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/6">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-emerald/60 to-emerald transition-[width] duration-1000 ease-out"
                      style={{ width: `${revenueWidth}%` }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {formatInr(month.revenue)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-[10px] tracking-wide text-muted-foreground uppercase">
                    Expenses
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/6">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-silver/40 to-silver/80 transition-[width] duration-1000 ease-out"
                      style={{ width: `${expenseWidth}%` }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {formatInr(month.expenses)}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
    </ul>
  );
}

export function InsightsPanel({
  insights,
  source,
  onAskAi,
  aiPending,
  aiError,
}: {
  insights: Insight[];
  source: "ai" | "computed";
  onAskAi: () => void;
  aiPending: boolean;
  aiError: string | null;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald/30 bg-emerald/10 text-emerald-200">
            <BrainCircuit className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-medium">
              {source === "ai" ? "Written by WEALTHOS AI" : "Computed from your entries"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {source === "ai"
                ? "The AI rephrased observations that were calculated from your records."
                : "Every observation is calculated from the entries you recorded."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAskAi}
          disabled={aiPending}
          className="flex items-center gap-2 rounded-full border border-emerald/40 bg-emerald/10 px-3 py-1.5 text-xs text-emerald-100 transition-all duration-300 hover:bg-emerald/20 disabled:opacity-60"
        >
          {aiPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
          )}
          {aiPending ? "Thinking…" : "Deepen with AI"}
        </button>
      </div>

      {aiError ? (
        <p role="alert" className="text-xs text-destructive">
          {aiError}
        </p>
      ) : null}

      <ul className="grid gap-3 sm:grid-cols-2">
        {insights.map((insight, index) => (
          <li
            key={insight.id}
            className={`group rounded-xl border p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] ${
              insight.tone === "positive"
                ? "border-emerald/25 bg-emerald/[0.06] hover:border-emerald/45"
                : insight.tone === "negative"
                  ? "border-white/12 bg-white/[0.03] hover:border-white/25"
                  : "border-border bg-white/[0.02] hover:border-white/20"
            }`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <p className="text-sm font-medium">{insight.title}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{insight.body}</p>
          </li>
        ))}
      </ul>

      <p className="text-[11px] leading-relaxed text-muted-foreground/80">
        Every figure in these insights is read from the entries you recorded. WEALTHOS does not
        model, estimate or fill in your financial performance.
      </p>
    </div>
  );
}

export function SummaryStrip({
  revenue,
  expenses,
  profit,
}: {
  revenue: number;
  expenses: number;
  profit: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
      <span>
        Revenue{" "}
        <CountUp value={revenue} format={(v) => formatInr(v)} className="tabular-nums text-foreground" />
      </span>
      <span>
        Expenses{" "}
        <CountUp value={expenses} format={(v) => formatInr(v)} className="tabular-nums text-foreground" />
      </span>
      <span>
        Profit{" "}
        <CountUp value={profit} format={(v) => formatInr(v)} className="tabular-nums text-foreground" />
      </span>
    </div>
  );
}
