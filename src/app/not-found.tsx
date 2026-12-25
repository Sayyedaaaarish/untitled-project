import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Page not found | WEALTHOS",
  description: "That page does not exist. Use the links below to get back to WEALTHOS.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-ice/30 bg-ice/10">
          <Compass className="h-6 w-6 text-ice-700" aria-hidden />
        </span>

        <p className="mt-8 text-xs font-semibold tracking-[0.24em] text-ice-700">ERROR 404</p>
        <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          This page does not exist
        </h1>
        <p className="mt-4 max-w-md text-pretty text-muted-foreground">
          The link may be out of date, or the page may have moved. Nothing you have saved is
          affected, and you can pick up where you left off.
        </p>

        <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="w-full rounded-lg sm:w-auto">
            <Link href="/">
              Back to WEALTHOS
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full rounded-lg sm:w-auto">
            <Link href="/command-center">Open Command Center</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
