import type { Metadata } from "next";
import { BusinessAssistant } from "./business-assistant";

export const metadata: Metadata = {
  title: "AI Assistant — WEALTHOS",
  description: "Solve business problems and plan your next moves with the WEALTHOS assistant.",
};

export default function AssistantPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">AI Business Assistant</h1>
        <p className="text-sm text-muted-foreground">
          Bring a real problem — pricing, a stuck launch, a slow month — and get a concrete
          next move.
        </p>
      </div>
      <BusinessAssistant />
    </div>
  );
}
