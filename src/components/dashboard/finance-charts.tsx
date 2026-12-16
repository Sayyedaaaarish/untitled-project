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
import type { HistoryPoint } from "@/lib/finance-types";

const SERIES = [
  { key: "revenue", label: "Revenue", color: "#34d399" },
  { key: "expenses", label: "Expenses", color: "#cbd5e1" },
  { key: "profit", label: "Profit", color: "#f0abfc" },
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
    <div className="rounded-xl border border-white/12 bg-[oklch(0.16_0.01_160/0.94)] px-3 py-2 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.9)] backdrop-blur-md">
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
                  ? "border-emerald/40 bg-emerald/10 text-foreground"
                  : "border-border bg-transparent text-muted-foreground hover:border-white/20 hover:text-foreground"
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

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="dashRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.38} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="dashProfit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f0abfc" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#f0abfc" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="rgba(255,255,255,0.35)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={6}
            />
            <YAxis
              stroke="rgba(255,255,255,0.35)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={54}
              tickFormatter={(v: number) => formatCompactInr(v)}
            />
            <Tooltip content={<GlassTooltip />} cursor={{ stroke: "rgba(52,211,153,0.28)" }} />
            {visible.includes("revenue") ? (
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#34d399"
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
                  stroke="#cbd5e1"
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
                stroke="#f0abfc"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                animationDuration={900}
              />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MonthlyPerformanceChart({ data }: { data: HistoryPoint[] }) {
  const max = useMemo(
    () => Math.max(1, ...data.flatMap((d) => [d.revenue, d.expenses])),
    [data],
  );

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          barGap={2}
        >
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="rgba(255,255,255,0.35)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            dy={6}
          />
          <YAxis
            stroke="rgba(255,255,255,0.35)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={54}
            tickFormatter={(v: number) => formatCompactInr(v)}
          />
          <Tooltip content={<GlassTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar
            dataKey="revenue"
            name="Revenue"
            fill="#34d399"
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            animationDuration={900}
          />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="rgba(203,213,225,0.35)"
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
            animationDuration={900}
          />
          <Line
            type="monotone"
            dataKey="profit"
            name="Profit"
            stroke="#f0abfc"
            strokeWidth={2}
            dot={false}
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="sr-only">Highest monthly revenue recorded: {formatInr(max)}.</p>
    </div>
  );
}
