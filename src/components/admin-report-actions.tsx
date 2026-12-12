"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { postJson } from "@/lib/client-api";

const STATUSES = [
  { value: "new", label: "New" },
  { value: "triaged", label: "Triaged" },
  { value: "closed", label: "Closed" },
];

export function AdminReportActions({
  reportId,
  initialStatus,
  initialNote,
}: {
  reportId: string;
  initialStatus: string;
  initialNote: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [note, setNote] = useState(initialNote ?? "");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setPending(true);
    setMessage(null);
    setError(null);
    const { error: saveError } = await postJson(`/api/admin/reports/${reportId}`, {
      status,
      adminNote: note.trim() ? note.trim() : undefined,
    });
    setPending(false);
    if (saveError) {
      setError(`${saveError} The report was not updated.`);
      return;
    }
    setMessage("Saved.");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="sr-only" htmlFor={`status-${reportId}`}>
          Status
        </label>
        <select
          id={`status-${reportId}`}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm"
        >
          {STATUSES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-lg"
          onClick={save}
          disabled={pending}
        >
          {pending ? (
            <>
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
              Saving…
            </>
          ) : (
            <>
              <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Update
            </>
          )}
        </Button>
      </div>

      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Internal note (optional, never shown to the user)"
        className="min-h-[72px] text-sm"
        maxLength={2000}
        aria-label="Internal note"
      />

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm text-emerald-200">{message}</p> : null}
    </div>
  );
}
