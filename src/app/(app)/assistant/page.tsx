import type { Metadata } from "next";
import { BusinessAssistant } from "./business-assistant";

export const metadata: Metadata = {
  title: "AI Assistant | WEALTHOS",
  description: "Solve business problems and plan your next moves with the WEALTHOS assistant.",
};

export default function AssistantPage() {
  return <BusinessAssistant />;
}
