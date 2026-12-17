"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notifyError, notifySuccess } from "@/components/motion/notify";
import { cn } from "@/lib/utils";

/**
 * Copies real text to the clipboard. The button only reports success once the
 * clipboard write has actually resolved.
 */
export function CopyButton({
  value,
  label = "Copy",
  className,
  variant = "ghost",
  size = "sm",
}: {
  value: string;
  label?: string;
  className?: string;
  variant?: "ghost" | "outline" | "secondary";
  size?: "xs" | "sm" | "default" | "icon";
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      setCopied(true);
      notifySuccess("Copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notifyError("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={copy}
      className={cn("gap-2", className)}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? (
        <span className="success-mark grid h-4 w-4 place-items-center rounded-full bg-ice/20">
          <Check className="h-2.5 w-2.5 text-ice-800" aria-hidden />
        </span>
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden />
      )}
      {size === "icon" ? null : copied ? "Copied" : label}
    </Button>
  );
}
