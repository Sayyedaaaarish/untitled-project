"use client";

import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactInr, formatInr } from "@/lib/format";
import { useInView } from "@/components/cinematic/use-in-view";
import type { HistoryPoint } from "@/lib/finance-types";

const SERIES = [
  { key: "revenue", label: "Revenue", color: "#3d93e8" },
  { key: "expenses", label: "Expenses", color: "#98a2b3" },
  { key: "profit", label: "Profit", color: "#2bb3a3" },
] as const;

type SeriesKey = (typeof SERIES)[number]["key"];

function GlassTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey?: string; value?: number; name?: string; color?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2 shadow-[0_18px_40px_-24px_rgb(16_24_40/0.35)] backdrop-blur-md">
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <ul className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <li key={entry.dataKey} className="flex items-center gap-2 text-xs">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: entry.color }}
              aria-hidden
            />
            <span className="text-muted-foreground">{entry.name}</span>
            <span className="ml-auto tabular-nums text-foreground">
              {formatInr(Number(entry.value ?? 0))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Holds the chart back until it scrolls into view, so the drawing animates
 * itself into existence instead of playing out off screen.
 */
function ChartViewport({
  height,
  children,
}: {
  height: string;
  children: React.ReactNode;
}) {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.2 });

  return (
    <div ref={ref as never} className={`w-full ${height}`}>
      {inView ? children : null}
    </div>
  );
}

export function CashFlowChart({ data }: { data: HistoryPoint[] }) {
  const [visible, setVisible] = useState<SeriesKey[]>(["revenue", "expenses"]);

  const toggle = (key: SeriesKey) => {
    setVisible((current) =>
      current.includes(key)
        ? current.filter((k) => k !== key)
        : [...current, key].sort(
            (a, b) => SERIES.findIndex((s) => s.key === a) - SERIES.findIndex((s) => s.key === b),
          ),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {SERIES.map((series) => {
          const on = visible.includes(series.key);
          return (
            <button
              key={series.key}
              type="button"
              onClick={() => toggle(series.key)}
              aria-pressed={on}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all duration-300 ${
                on
                  ? "border-ice/40 bg-ice/10 text-foreground"
                  : "border-border bg-transparent text-muted-foreground hover:border-ice-300 hover:text-foreground"
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full transition-opacity"
                style={{ backgroundColor: series.color, opacity: on ? 1 : 0.35 }}
                aria-hidden
              />
              {series.label}
            </button>
          );
        })}
      </div>

      <ChartViewport height="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="dashRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3d93e8" stopOpacity={0.38} />
                <stop offset="100%" stopColor="#3d93e8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="dashProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2bb3a3" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#2bb3a3" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(16,24,40,0.06)" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="rgba(102,112,133,0.85)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={6}
            />
            <YAxis
              stroke="rgba(102,112,133,0.85)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={54}
              tickFormatter={(v: number) => formatCompactInr(v)}
            />
            <Tooltip content={<GlassTooltip />} cursor={{ stroke: "rgba(61,147,232,0.25)" }} />
            {visible.includes("revenue") ? (
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#3d93e8"
                strokeWidth={2}
                fill="url(#dashRevenue)"
                animationDuration={900}
              />
            ) : null}
            {visible.includes("expenses") ? (
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#98a2b3"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="transparent"
                  animationDuration={900}
                />
            ) : null}
            {visible.includes("profit") ? (
              <Line
                type="monotone"
                dataKey="profit"
                name="Profit"
                stroke="#2bb3a3"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                animationDuration={900}
              />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </ChartViewport>
    </div>
  );
}

export function MonthlyPerformanceChart({ data }: { data: HistoryPoint[] }) {
  const max = useMemo(
    () => Math.max(1, ...data.flatMap((d) => [d.revenue, d.expenses])),
    [data],
  );

  return (
    <ChartViewport height="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          barGap={2}
        >
          <CartesianGrid stroke="rgba(16,24,40,0.06)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="rgba(102,112,133,0.85)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            dy={6}
          />
          <YAxis
            stroke="rgba(102,112,133,0.85)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={54}
            tickFormatter={(v: number) => formatCompactInr(v)}
          />
          <Tooltip content={<GlassTooltip />} cursor={{ fill: "rgba(16,24,40,0.03)" }} />
          <Bar
            dataKey="revenue"
            name="Revenue"
            fill="#3d93e8"
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            animationDuration={900}
          />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="rgba(152,162,179,0.45)"
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            animationDuration={900}
          />
          <Line
            type="monotone"
            dataKey="profit"
            name="Profit"
            stroke="#2bb3a3"
            strokeWidth={2}
            dot={false}
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="sr-only">Highest monthly revenue recorded: {formatInr(max)}.</p>
    </ChartViewport>
  );
}
