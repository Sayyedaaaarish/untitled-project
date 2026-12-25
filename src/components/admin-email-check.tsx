"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Lets an admin confirm that the deployment can really deliver email, without
 * needing shell access to the host.
 */
export function AdminEmailCheck({ defaultTo }: { defaultTo: string }) {
  const [to, setTo] = useState(defaultTo);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string; hint?: string; provider?: string }
        | null;
      if (!res.ok || !data?.ok) {
        setResult({
          ok: false,
          message:
            data?.hint ??
            data?.error ??
            "The email could not be sent. Check the provider settings.",
        });
        return;
      }
      setResult({ ok: true, message: `Test email sent with ${data.provider}.` });
    } catch {
      setResult({ ok: false, message: "The server could not be reached. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <div className="space-y-2">
        <Label htmlFor="email-test-to">Send a test email to</Label>
        <Input
          id="email-test-to"
          type="email"
          autoComplete="email"
          value={to}
          onChange={(event) => setTo(event.target.value)}
          required
        />
      </div>
      <Button type="submit" variant="outline" className="rounded-lg" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            Sending…
          </>
        ) : (
          <>
            <Send className="mr-2 h-4 w-4" aria-hidden />
            Send test email
          </>
        )}
      </Button>
      {result ? (
        <p
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
            result.ok
              ? "border-ice/30 bg-ice/10 text-ice-800"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          {result.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          )}
          {result.message}
        </p>
      ) : null}
    </form>
  );
}
