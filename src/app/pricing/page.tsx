import type { Metadata } from "next";
import Link from "next/link";
import { PricingTable } from "@/components/pricing-table";
import { PaymentsNotice } from "@/components/payments-notice";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { livePaymentsEnabled } from "@/lib/payments";

export const metadata: Metadata = {
  title: "Pricing | WEALTHOS",
  description: "Free and Pro plans for WEALTHOS.",
};

export default function PricingPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Start free. Upgrade when it pays.
          </h1>
          <p className="mt-4 text-muted-foreground">
            Every limit below is enforced on your account, so you always know where you
            stand.
          </p>
        </div>
        <div className="mx-auto mt-8 max-w-2xl">
          <PaymentsNotice />
        </div>
        <div className="mt-10">
          <PricingTable livePaymentsEnabled={livePaymentsEnabled()} />
        </div>
        <div className="mt-12 flex justify-center">
          <Button asChild variant="outline" className="rounded-lg">
            <Link href="/auth/sign-up">Create a free account</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
