"use client";

import { toast as sonnerToast } from "sonner";
import { Check } from "lucide-react";

/**
 * A success icon that draws itself in.
 *
 * The tick is drawn with a dash offset so it reads as a stroke being drawn
 * rather than as a static glyph popping in.
 */
export function SuccessIcon() {
  return (
    <span className="success-mark grid h-5 w-5 place-items-center rounded-full bg-ice/15 ring-1 ring-ice/40">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
        <path
          d="M2.5 6.2 4.8 8.5 9.5 3.5"
          stroke="rgb(166 219 255)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            strokeDasharray: 12,
            strokeDashoffset: 12,
            animation: "success-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both",
          }}
        />
      </svg>
    </span>
  );
}

/**
 * A short, animated confirmation for an action that just succeeded.
 *
 * Messages stay factual: what happened, and where it went.
 */
export function notifySuccess(message: string, description?: string) {
  sonnerToast.success(message, {
    description,
    icon: <SuccessIcon />,
    duration: 3800,
  });
}

export function notifyError(message: string, description?: string) {
  sonnerToast.error(message, { description, duration: 5000 });
}

export function notifyInfo(message: string, description?: string) {
  sonnerToast(message, { description, duration: 3200 });
}

/** Re-exported so call sites can show a plain progress toast while waiting. */
export const notifyLoading = (message: string) =>
  sonnerToast.loading(message, { duration: Infinity });

export { Check };
