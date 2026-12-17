"use client";

import { useEffect, useState } from "react";
import { Bug, Check, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { postJson } from "@/lib/client-api";
import { notifySuccess } from "@/components/motion/notify";
import { AiLoader } from "@/components/motion/ai-loader";

type Kind = "feedback" | "bug";

export function FeedbackForm() {
  const [kind, setKind] = useState<Kind>("feedback");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [pageUrl, setPageUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setPageUrl(window.location.pathname);
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: submitError } = await postJson("/api/feedback", {
      type: kind,
      title,
      message,
      severity: kind === "bug" ? severity : undefined,
      pageUrl: pageUrl || undefined,
    });
    setPending(false);
    if (submitError) {
      setError(`${submitError} Your report was not sent — please try again.`);
      return;
    }
    setSent(true);
    setTitle("");
    setMessage("");
    notifySuccess(
      kind === "bug" ? "Bug report sent" : "Thanks for the feedback",
      "The beta team reads every report.",
    );
  }

  if (sent) {
    return (
      <Card className="surface">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <span className="success-mark grid h-6 w-6 place-items-center rounded-full bg-ice/15 ring-1 ring-ice/40">
              <Check className="h-3.5 w-3.5 text-ice-800" aria-hidden />
            </span>
            Thanks — report received
          </CardTitle>
          <CardDescription>
            The team reads every report during the beta. You can send another one whenever you
            like.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="rounded-lg" onClick={() => setSent(false)}>
            Send another report
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="surface">
      <CardHeader>
        <CardTitle className="text-xl">Send a report</CardTitle>
        <CardDescription>
          Tell us what is working, what is missing, or what broke. Only the beta team can read
          this.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Report type">
            <button
              type="button"
              onClick={() => setKind("feedback")}
              aria-pressed={kind === "feedback"}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm transition-colors ${
                kind === "feedback"
                  ? "border-ice/50 bg-ice/10 text-ice-800"
                  : "border-border text-muted-foreground hover:bg-accent"
              }`}
            >
              <Lightbulb className="h-4 w-4" aria-hidden />
              Feedback
            </button>
            <button
              type="button"
              onClick={() => setKind("bug")}
              aria-pressed={kind === "bug"}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm transition-colors ${
                kind === "bug"
                  ? "border-destructive/50 bg-destructive/10 text-destructive"
                  : "border-border text-muted-foreground hover:bg-accent"
              }`}
            >
              <Bug className="h-4 w-4" aria-hidden />
              Bug
            </button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="report-title">
              {kind === "bug" ? "What broke?" : "Short summary"}
            </Label>
            <Input
              id="report-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={kind === "bug" ? "Dashboard totals do not match my transactions" : "Loving the idea generator"}
              maxLength={160}
              required
            />
          </div>

          {kind === "bug" ? (
            <div className="space-y-2">
              <Label htmlFor="report-severity">How much did it affect you?</Label>
              <select
                id="report-severity"
                value={severity}
                onChange={(event) => setSeverity(event.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-base sm:text-sm"
              >
                <option value="low">Minor annoyance</option>
                <option value="medium">I could not finish a task</option>
                <option value="high">I lost data or could not work at all</option>
              </select>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="report-message">
              {kind === "bug" ? "What happened, and what did you expect?" : "Tell us more"}
            </Label>
            <Textarea
              id="report-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={
                kind === "bug"
                  ? "I added a transaction of 5000, then the dashboard still shows 0 for June."
                  : "The business builder gave me a plan I could actually use."
              }
              className="min-h-[140px] text-base sm:text-sm"
              maxLength={4000}
              required
            />
          </div>

          <p className="text-xs text-muted-foreground">
            The page you are on ({pageUrl || "this page"}) is attached so we can reproduce the
            problem. No other data is collected.
          </p>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full rounded-lg" disabled={pending}>
            {pending ? (
              <AiLoader label="Sending…" size="sm" />
            ) : kind === "bug" ? (
              "Report bug"
            ) : (
              "Send feedback"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
