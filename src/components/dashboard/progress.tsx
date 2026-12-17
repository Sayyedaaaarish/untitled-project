"use client";

import { useInView } from "@/components/cinematic/use-in-view";

/**
 * Progress indicators that fill up smoothly once they enter the viewport.
 *
 * Both shapes read the same value so a bar and a ring never disagree.
 */
export function ProgressBar({
  value,
  tone = "ice",
  className,
  label,
}: {
  /** 0 to 100. */
  value: number;
  tone?: "ice" | "silver" | "rose";
  className?: string;
  label?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.35 });
  const clamped = Math.max(0, Math.min(100, value));
  const fill =
    tone === "ice"
      ? "linear-gradient(90deg, rgb(44 123 209), rgb(166 219 255))"
      : tone === "rose"
        ? "linear-gradient(90deg, rgb(229 72 77), rgb(229 72 77))"
        : "linear-gradient(90deg, rgb(124 141 166), rgb(152 162 179))";

  return (
    <div
      ref={ref as never}
      className={`h-1.5 w-full overflow-hidden rounded-full bg-ice-100 ${className ?? ""}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-full transition-[width] duration-1000 ease-out"
        style={{
          width: inView ? `${clamped}%` : "0%",
          backgroundImage: fill,
          boxShadow: "0 0 18px rgb(128 191 255 / 0.35)",
        }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 92,
  stroke = 7,
  tone = "ice",
  children,
}: {
  /** 0 to 100. */
  value: number;
  size?: number;
  stroke?: number;
  tone?: "ice" | "silver" | "rose";
  children?: React.ReactNode;
}) {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.35 });
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const color =
    tone === "ice"
      ? "rgb(154 211 255)"
      : tone === "rose"
        ? "rgb(229 72 77)"
        : "rgb(152 162 179)";

  return (
    <div ref={ref as never} className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(16 24 40 / 0.08)"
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
          strokeDashoffset={inView ? offset : circumference}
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
