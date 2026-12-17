import type { CSSProperties } from "react";

/**
 * The WEALTHOS wordmark, revealed one letter at a time.
 *
 * Each letter carries its own index as a CSS variable so the stagger lives in
 * the stylesheet and costs no JavaScript.
 */
export function KineticWordmark({
  text = "WEALTHOS",
  className,
}: {
  text?: string;
  className?: string;
}) {
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden className="cine-wordmark">
        {text.split("").map((letter, index) => (
          <span
            key={`${letter}-${index}`}
            className="cine-letter"
            style={{ "--i": index } as CSSProperties}
          >
            {letter}
          </span>
        ))}
      </span>
    </span>
  );
}
