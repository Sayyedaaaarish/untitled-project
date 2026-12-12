"use client";

import { AlertCircle, Check, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  pending: boolean;
  error: string | null;
  success: string | null;
  onRetry?: () => void;
  submitLabel: string;
  busyLabel: string;
  disabled?: boolean;
  children: React.ReactNode;
};

/** Standard three-state wrapper: in progress, success and error for any async action. */
export function ActionState({
  pending,
  error,
  success,
  onRetry,
  submitLabel,
  busyLabel,
  disabled,
  children,
}: Props) {
  return (
    <div className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </span>
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0 rounded-lg">
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Try again
            </Button>
          ) : null}
        </div>
      ) : null}

      {success ? (
        <p className="flex items-center gap-2 rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-sm text-emerald-200">
          <Check className="h-4 w-4" aria-hidden />
          {success}
        </p>
      ) : null}

      {children}

      <Button type="submit" disabled={pending || disabled} className="w-full rounded-lg">
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            {busyLabel}
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </div>
  );
}
