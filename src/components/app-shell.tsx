"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Sparkles, Sparkle } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { AppNav } from "@/components/app-nav";
import { MobileNav } from "@/components/mobile-nav";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { getJson } from "@/lib/client-api";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession();
  const pathname = usePathname();
  const [plan, setPlan] = useState<"free" | "pro" | null>(null);

  useEffect(() => {
    if (!session?.user) {
      setPlan(null);
      return;
    }
    getJson<{ plan: "free" | "pro" }>("/api/usage").then(({ data }) => {
      if (data?.plan) setPlan(data.plan);
    });
  }, [session]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-border/70 bg-sidebar/60 lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-border/70 px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ice/15 ring-1 ring-ice/30">
              <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
            </span>
            <span className="text-sm font-extrabold tracking-[0.24em]">WEALTHOS</span>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
          <AppNav />
        </div>
        <div className="border-t border-border/70 p-3">
          <div className="rounded-lg border border-border bg-card/60 p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkle className="h-3.5 w-3.5 text-ice-700" aria-hidden />
              <span>
                {isPending ? "Loading" : plan === "pro" ? "Pro plan" : plan === "free" ? "Free plan" : "Guest"}
              </span>
            </div>
            {session ? (
              <Button asChild variant="outline" size="sm" className="mt-2 w-full rounded-lg">
                <Link href="/plan">View plans</Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="mt-2 w-full rounded-lg">
                <Link href="/pricing">See plans</Link>
              </Button>
            )}
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-border/70 bg-background/80 px-4 backdrop-blur-xl sm:gap-4 sm:px-6 lg:justify-end">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ice/15 ring-1 ring-ice/30">
              <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
            </span>
            <span className="text-sm font-extrabold tracking-[0.24em]">WEALTHOS</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <AccountMenu />
            <MobileNav />
          </div>
        </header>
        <main
          key={pathname}
          className="page-enter mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
