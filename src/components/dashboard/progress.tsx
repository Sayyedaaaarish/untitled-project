"use client";

/**
 * Progress indicators that fill up smoothly once they enter the viewport.
 *
 * Both shapes read the same value so a bar and a ring never disagree.
 */
export function ProgressBar({
  value,
  tone = "emerald",
  className,
  label,
}: {
  /** 0 to 100. */
  value: number;
  tone?: "emerald" | "silver" | "rose";
  className?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill =
    tone === "emerald"
      ? "linear-gradient(90deg, oklch(0.62 0.16 163), oklch(0.85 0.16 163))"
      : tone === "rose"
        ? "linear-gradient(90deg, oklch(0.55 0.18 25), oklch(0.72 0.16 25))"
        : "linear-gradient(90deg, oklch(0.6 0.02 260), oklch(0.86 0.01 260))";

  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-white/8 ${className ?? ""}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-full transition-[width] duration-1000 ease-out"
        style={{
          width: `${clamped}%`,
          backgroundImage: fill,
          boxShadow: "0 0 18px oklch(0.72 0.17 163 / 0.35)",
        }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 92,
  stroke = 7,
  tone = "emerald",
  children,
}: {
  /** 0 to 100. */
  value: number;
  size?: number;
  stroke?: number;
  tone?: "emerald" | "silver" | "rose";
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const color =
    tone === "emerald"
      ? "oklch(0.78 0.16 163)"
      : tone === "rose"
        ? "oklch(0.72 0.16 25)"
        : "oklch(0.86 0.01 260)";

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="oklch(1 0 0 / 0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
            filter: `drop-shadow(0 0 6px ${color})`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  );
}
