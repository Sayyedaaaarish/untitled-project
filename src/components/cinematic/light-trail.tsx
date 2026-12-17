/**
 * A slow ribbon of light that drifts across the page.
 *
 * It is a single SVG path with an animated dash pattern, so it costs one
 * element and no scripting.
 */
export function LightTrail({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 420"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="cineTrailGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgb(128 191 255 / 0)" />
          <stop offset="30%" stopColor="rgb(128 191 255 / 0.75)" />
          <stop offset="62%" stopColor="rgb(220 241 255 / 0.9)" />
          <stop offset="100%" stopColor="rgb(152 162 179 / 0)" />
        </linearGradient>
        <filter id="cineTrailGlow" x="-10%" y="-60%" width="120%" height="220%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <path
        className="cine-trail-glow"
        d="M-80 340 C 180 60 420 400 660 210 C 860 50 1040 120 1280 40"
        stroke="url(#cineTrailGradient)"
        strokeWidth="4"
        strokeLinecap="round"
        filter="url(#cineTrailGlow)"
      />
      <path
        className="cine-trail"
        d="M-80 340 C 180 60 420 400 660 210 C 860 50 1040 120 1280 40"
        stroke="url(#cineTrailGradient)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
