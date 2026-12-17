"use client";

/**
 * The shared "the AI is working" indicator.
 *
 * Two rings orbit a pulsing core. It is drawn entirely with CSS so it keeps
 * running while the main thread is busy with a generation request. The
 * spinning parts are hidden from assistive technology; the label stays
 * readable so the busy state is still announced.
 */
export function AiLoader({
  label = "Generating",
  size = "md",
}: {
  label?: string;
  size?: "sm" | "md" | "lg";
}) {
  const scale = size === "lg" ? 1.35 : size === "sm" ? 0.7 : 1;

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="ai-orbit"
        aria-hidden
        style={{ transform: `scale(${scale})` }}
      >
        <span className="ai-orbit-core" />
      </span>
      <span className="relative overflow-hidden text-sm text-current">
        {label}
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-transparent via-ice-200/60 to-transparent"
          style={{
            transform: "translateX(-100%)",
            animation: "skeleton-sweep 1.6s ease-in-out infinite",
          }}
        />
      </span>
    </span>
  );
}

/**
 * A panel-shaped placeholder used while a page or card is loading.
 */
export function Skeleton({
  className = "",
  rounded = "rounded-lg",
}: {
  className?: string;
  rounded?: string;
}) {
  return <div className={`skeleton ${rounded} ${className}`} aria-hidden />;
}

/** A stack of lines that stands in for a paragraph while it loads. */
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className="skeleton-line" rounded="rounded-full" />
      ))}
    </div>
  );
}

/**
 * A full loading screen: skeleton cards in the shape of the page below.
 */
export function SkeletonScreen({ cards = 3 }: { cards?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-64" rounded="rounded-lg" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, index) => (
          <Skeleton key={index} className="h-28" rounded="rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72" rounded="rounded-xl" />
    </div>
  );
}
