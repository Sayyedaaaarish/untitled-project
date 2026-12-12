import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback-form";

export const metadata: Metadata = {
  title: "Feedback & Bugs — WEALTHOS",
  description: "Tell the WEALTHOS team what works, what is missing, or what broke.",
};

export default function FeedbackPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Feedback & bugs</h1>
        <p className="text-sm text-muted-foreground">
          Private beta users shape WEALTHOS directly. Every report goes to the beta team only.
        </p>
      </div>
      <FeedbackForm />
    </div>
  );
}
