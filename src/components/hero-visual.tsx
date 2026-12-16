/**
 * The hero visual: a stylised growth curve with connected nodes, standing in
 * for an idea that becomes a business.
 *
 * It is plain SVG plus CSS animation so it stays cheap to render: no canvas,
 * no layout thrash, and it scales down cleanly on small screens.
 */
export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
      <div
        aria-hidden
        className="absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(28rem_18rem_at_50%_35%,oklch(0.72_0.17_163/0.18),transparent_70%)] blur-2xl"
      />
      <div className="surface relative overflow-hidden rounded-2xl p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          <span>Connected systems</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald" />
            </span>
            Live
          </span>
        </div>

        <svg
          viewBox="0 0 420 220"
          role="img"
          aria-label="A rising growth curve connecting the stages of building a business"
          className="mt-4 h-auto w-full"
        >
          <defs>
            <linearGradient id="wealthos-growth" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="oklch(0.72 0.17 163)" stopOpacity="0.25" />
              <stop offset="55%" stopColor="oklch(0.78 0.16 163)" />
              <stop offset="100%" stopColor="oklch(0.92 0.1 163)" />
            </linearGradient>
            <linearGradient id="wealthos-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.72 0.17 163)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="oklch(0.72 0.17 163)" stopOpacity="0" />
            </linearGradient>
            <filter id="wealthos-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* grid */}
          <g stroke="oklch(1 0 0 / 8%)" strokeWidth="1">
            {[30, 70, 110, 150, 190].map((y) => (
              <line key={y} x1="0" y1={y} x2="420" y2={y} />
            ))}
            {[70, 140, 210, 280, 350].map((x) => (
              <line key={x} x1={x} y1="10" x2={x} y2="200" />
            ))}
          </g>

          {/* connections between the systems */}
          <g stroke="oklch(0.72 0.17 163 / 35%)" strokeWidth="1" strokeDasharray="4 6">
            <path className="wealthos-dash" d="M60 150 L140 118 L215 126 L300 78 L375 42" />
          </g>

          {/* growth area */}
          <path
            d="M20 176 L60 150 L140 118 L215 126 L300 78 L375 42 L400 30 L400 200 L20 200 Z"
            fill="url(#wealthos-fill)"
          />

          {/* growth curve */}
          <path
            className="wealthos-draw"
            d="M20 176 L60 150 L140 118 L215 126 L300 78 L375 42 L400 30"
            fill="none"
            stroke="url(#wealthos-growth)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#wealthos-glow)"
          />

          {/* nodes */}
          {[
            { x: 60, y: 150, r: 4 },
            { x: 140, y: 118, r: 5 },
            { x: 215, y: 126, r: 4 },
            { x: 300, y: 78, r: 6 },
            { x: 375, y: 42, r: 5 },
          ].map((node, index) => (
            <g key={`${node.x}-${node.y}`} className="wealthos-node" style={{ animationDelay: `${index * 220}ms` }}>
              <circle cx={node.x} cy={node.y} r={node.r + 7} fill="oklch(0.72 0.17 163 / 14%)" />
              <circle cx={node.x} cy={node.y} r={node.r} fill="oklch(0.85 0.14 163)" />
            </g>
          ))}
        </svg>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Ideas", value: "Generate" },
            { label: "Business", value: "Build" },
            { label: "Revenue", value: "Track" },
          ].map((stage) => (
            <div
              key={stage.label}
              className="rounded-xl border border-border/70 bg-background/50 px-2 py-3"
            >
              <p className="text-sm font-medium">{stage.label}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.15em] text-emerald-300/80">
                {stage.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
