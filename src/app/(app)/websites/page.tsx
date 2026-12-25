import type { Metadata } from "next";
import { WebsiteBuilder } from "./website-builder";

export const metadata: Metadata = {
  title: "Website Builder | WEALTHOS",
  description: "Generate and publish a landing page for your business.",
};

export default function WebsitesPage() {
  return <WebsiteBuilder />;
}
