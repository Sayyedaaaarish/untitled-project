import type { Metadata } from "next";
import { WealthDashboard } from "./wealth-dashboard";

export const metadata: Metadata = {
  title: "Wealth Dashboard — WEALTHOS",
  description: "Track real revenue, expenses, profit and monthly targets.",
};

export default function DashboardPage() {
  return <WealthDashboard />;
}
