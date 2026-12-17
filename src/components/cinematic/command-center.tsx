"use client";

import { useInView } from "@/components/cinematic/use-in-view";

type NodeDef = {
  key: string;
  label: string;
  detail: string;
  x: number;
  y: number;
};

const DESKTOP: NodeDef[] = [
  { key: "ideas", label: "Ideas", detail: "AI Idea Generator", x: 100, y: 96 },
  { key: "plans", label: "Business Plans", detail: "AI Business Builder", x: 305, y: 262 },
  { key: "products", label: "Digital Products", detail: "Product Studio", x: 505, y: 96 },
  { key: "websites", label: "Websites", detail: "Website Builder", x: 700, y: 262 },
  { key: "marketing", label: "Marketing", detail: "Marketing Studio", x: 880, y: 96 },
];

const MOBILE: NodeDef[] = [
  { key: "ideas", label: "Ideas", detail: "AI Idea Generator", x: 170, y: 70 },
  { key: "plans", label: "Business Plans", detail: "AI Business Builder", x: 170, y: 190 },
  { key: "products", label: "Digital Products", detail: "Product Studio", x: 170, y: 310 },
  { key: "websites", label: "Websites", detail: "Website Builder", x: 170, y: 430 },
  { key: "marketing", label: "Marketing", detail: "Marketing Studio", x: 170, y: 550 },
];

const DESKTOP_VIEWBOX = "0 -80 960 450";
const MOBILE_VIEWBOX = "0 -20 340 700";

function link(from: NodeDef, to: NodeDef) {
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  // Push the control point off the straight line so the connection reads as a curve.
  const bend = distance * 0.16;
  const cx = midX + (-dy / distance) * bend;
  const cy = midY + (dx / distance) * bend;
  return `M ${from.x} ${from.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x} ${to.y}`;
}

/**
 * The command center: five studios wired together in the order they are used.
 *
 * The connections are plain SVG paths that draw themselves once the diagram
 * scrolls into view. Nothing here is animated by JavaScript beyond a single
 * IntersectionObserver.
 */
export function CommandCenter() {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.25 });

  return (
    <div ref={ref} className="relative">
      <svg
        viewBox={DESKTOP_VIEWBOX}
        className="cine-command hidden h-auto w-full md:block"
        role="img"
        aria-label="Ideas feed into business plans, digital products, websites and marketing, which feed results back into new ideas."
      >
        <defs>
          <linearGradient id="cineLink" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgb(128 191 255 / 0.15)" />
            <stop offset="50%" stopColor="rgb(166 219 255 / 0.85)" />
            <stop offset="100%" stopColor="rgb(128 191 255 / 0.15)" />
          </linearGradient>
        </defs>

        {DESKTOP.slice(0, -1).map((node, index) => {
          const next = DESKTOP[index + 1];
          const d = link(node, next);
          return (
            <g key={`${node.key}-${next.key}`}>
              <path className="cine-link-base" d={d} pathLength={1} />
              <path
                className="cine-link"
                d={d}
                pathLength={1}
                style={{ "--d": `${index * 0.16}s` } as React.CSSProperties}
              />
            </g>
          );
        })}

        {/* The feedback loop: every campaign teaches you what to build next. */}
        <path
          className="cine-link-base"
          d="M 880 96 C 880 -34 100 -34 100 96"
          pathLength={1}
        />
        <path
          className="cine-link cine-link-loop"
          d="M 880 96 C 880 -34 100 -34 100 96"
          pathLength={1}
          style={{ "--d": "0.8s" } as React.CSSProperties}
        />
        <text className="cine-link-label" x={490} y={-30} textAnchor="middle">
          what worked, what to build next
        </text>

        {DESKTOP.map((node, index) => (
          <g
            key={node.key}
            className="cine-node"
            style={{ "--d": `${0.25 + index * 0.16}s` } as React.CSSProperties}
          >
            <circle className="cine-node-halo" cx={node.x} cy={node.y} r={16} />
            <circle className="cine-node-ring" cx={node.x} cy={node.y} r={16} />
            <circle className="cine-node-core" cx={node.x} cy={node.y} r={6} />
            <text className="cine-node-text" x={node.x} y={node.y + 42} textAnchor="middle">
              {node.label}
            </text>
            <text className="cine-node-sub" x={node.x} y={node.y + 62} textAnchor="middle">
              {node.detail}
            </text>
          </g>
        ))}
      </svg>

      <svg
        viewBox={MOBILE_VIEWBOX}
        className="cine-command h-auto w-full md:hidden"
        role="img"
        aria-label="Ideas feed into business plans, digital products, websites and marketing, which feed results back into new ideas."
      >
        {MOBILE.slice(0, -1).map((node, index) => {
          const next = MOBILE[index + 1];
          return (
            <g key={`${node.key}-${next.key}`}>
              <path
                className="cine-link-base"
                d={`M ${node.x} ${node.y + 20} L ${next.x} ${next.y - 20}`}
                pathLength={1}
              />
              <path
                className="cine-link"
                d={`M ${node.x} ${node.y + 20} L ${next.x} ${next.y - 20}`}
                pathLength={1}
                style={{ "--d": `${index * 0.16}s` } as React.CSSProperties}
              />
            </g>
          );
        })}
        {MOBILE.map((node, index) => (
          <g
            key={node.key}
            className="cine-node"
            style={{ "--d": `${0.25 + index * 0.16}s` } as React.CSSProperties}
          >
            <circle className="cine-node-halo" cx={node.x} cy={node.y} r={16} />
            <circle className="cine-node-ring" cx={node.x} cy={node.y} r={16} />
            <circle className="cine-node-core" cx={node.x} cy={node.y} r={6} />
            <text className="cine-node-text" x={node.x} y={node.y + 42} textAnchor="middle">
              {node.label}
            </text>
            <text className="cine-node-sub" x={node.x} y={node.y + 62} textAnchor="middle">
              {node.detail}
            </text>
          </g>
        ))}
      </svg>

      <ul className="sr-only">
        {DESKTOP.map((node) => (
          <li key={node.key}>
            {node.label} — {node.detail}
          </li>
        ))}
      </ul>

      <span
        aria-hidden
        className={`cine-command-veil pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          inView ? "opacity-0" : "opacity-100"
        }`}
      />
    </div>
  );
}
