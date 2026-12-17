"use client";

import Link from "next/link";
import { ArrowRight, Lock, TrendingUp } from "lucide-react";
import { CountUp } from "@/components/dashboard/count-up";
import { ProgressBar } from "@/components/dashboard/progress";
import { useInView } from "@/components/cinematic/use-in-view";
import { formatInr } from "@/lib/format";

export type WealthPreviewData = {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
  projection: number;
  revenueTarget: number;
  entries: number;
  series: { label: string; revenue: number; expenses: number }[];
};

/**
 * A live view of the user's own dashboard.
 *
 * Every figure comes from the signed-in user's saved records. Nothing is
 * invented: a visitor who is not signed in sees an honest empty state
 * instead of sample numbers.
 */
export function WealthPreview({ data, signedIn }: { data: WealthPreviewData | null; signedIn: boolean }) {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.15 });

  if (!signedIn || !data) {
    return (
      <div
        ref={ref as never}
        className="surface card-glow relative overflow-hidden rounded-2xl p-6 sm:p-8"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,oklch(0.72_0.17_163/0.14),transparent_70%)]"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-ice/25 bg-ice/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-ice-800">
            <Lock className="h-3 w-3" aria-hidden />
            Live dashboard
          </span>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
            This panel is wired to your own ledger. Sign in and record real revenue and
            expenses — the charts below fill themselves with your numbers, never with
            sample data.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {["Revenue (actual)", "Expenses (actual)", "Profit (actual)", "Revenue (projection)"].map(
              (label) => (
                <div
                  key={label}
                  className="rounded-xl border border-border/70 bg-background/50 p-4"
                >
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <div className="mt-3 h-7 w-24 overflow-hidden rounded-md shimmer" aria-hidden />
                </div>
              ),
            )}
          </div>

          <Link
            href="/auth/sign-in"
            className="link-wipe mt-6 inline-flex items-center gap-1.5 text-sm text-ice-700 transition-colors hover:text-ice-800"
          >
            Sign in to load your numbers
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  const target = data.revenueTarget;
  const attainment = target > 0 ? Math.min(100, (data.revenue / target) * 100) : 0;

  const cards = [
    { label: "Revenue (actual)", value: data.revenue, hint: "Money that came in" },
    { label: "Expenses (actual)", value: data.expenses, hint: "Money that went out" },
    { label: "Profit (actual)", value: data.profit, hint: "Revenue minus expenses" },
    {
      label: "Revenue (projection)",
      value: data.projection,
      hint: "Your forecast, kept separate",
    },
  ];

  return (
    <div ref={ref as never} className="surface card-glow relative overflow-hidden rounded-2xl p-6 sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,oklch(0.72_0.17_163/0.14),transparent_70%)]"
      />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-ice/25 bg-ice/10 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-ice-800">
            <TrendingUp className="h-3 w-3" aria-hidden />
            Your live numbers
          </span>
          <span className="font-mono text-xs text-muted-foreground">{data.month}</span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {cards.map((card) => (
            <div
              key={card.label}
              className="cine-card-lift rounded-xl border border-border/70 bg-background/50 p-4"
            >
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums">
                <CountUp
                  value={card.value}
                  format={(v) => formatInr(v)}
                  startOnView
                />
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground/80">{card.hint}</p>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {target > 0 ? "Progress against your monthly revenue target" : "No monthly target set"}
            </p>
            <p className="text-xs tabular-nums text-ice-800">
              {target > 0 ? `${Math.round(attainment)}%` : "—"}
            </p>
          </div>
          <div className="mt-2">
            <ProgressBar value={attainment} label="Progress against your monthly revenue target" />
          </div>
        </div>

        <div className={`mt-7 ${inView ? "cine-live" : ""}`}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs text-muted-foreground">Last six months, as recorded</p>
            <p className="text-[11px] text-muted-foreground/80">
              {data.entries === 0
                ? "No entries recorded yet"
                : `${data.entries} ${data.entries === 1 ? "entry" : "entries"} this month`}
            </p>
          </div>
          <MiniSeries series={data.series} />
        </div>

        <Link
          href="/dashboard"
          className="link-wipe mt-6 inline-flex items-center gap-1.5 text-sm text-ice-700 transition-colors hover:text-ice-800"
        >
          Open the full dashboard
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/**
 * Six months of real revenue and expenses, drawn as plain SVG bars.
 */
function MiniSeries({ series }: { series: WealthPreviewData["series"] }) {
  const width = 600;
  const height = 190;
  const baseline = 150;
  const max = Math.max(
    1,
    ...series.flatMap((point) => [point.revenue, point.expenses]),
  );
  const slot = width / Math.max(1, series.length);
  const barWidth = Math.min(26, slot * 0.28);

  return (
    <div className="mt-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Revenue and expenses recorded in each of the last six months"
      >
        <line
          x1="0"
          y1={baseline}
          x2={width}
          y2={baseline}
          stroke="rgba(16,24,40,0.12)"
          strokeWidth="1"
        />
        {series.map((point, index) => {
          const centre = slot * index + slot / 2;
          const revenueHeight = (point.revenue / max) * (baseline - 12);
          const expenseHeight = (point.expenses / max) * (baseline - 12);
          return (
            <g key={point.label}>
              <rect
                className="cine-bar-value"
                x={centre - barWidth - 3}
                y={baseline - revenueHeight}
                width={barWidth}
                height={Math.max(revenueHeight, 0)}
                rx="4"
                fill="url(#previewRevenue)"
                style={{ "--d": `${index * 0.08}s` } as React.CSSProperties}
              />
              <rect
                className="cine-bar-value"
                x={centre + 3}
                y={baseline - expenseHeight}
                width={barWidth}
                height={Math.max(expenseHeight, 0)}
                rx="4"
                fill="rgba(152,162,179,0.45)"
                style={{ "--d": `${index * 0.08 + 0.04}s` } as React.CSSProperties}
              />
              <text
                x={centre}
                y={baseline + 24}
                textAnchor="middle"
                fill="rgba(102,112,133,0.85)"
                fontSize="15"
              >
                {point.label}
              </text>
            </g>
          );
        })}
        <defs>
          <linearGradient id="previewRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3d93e8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#3d93e8" stopOpacity="0.25" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
