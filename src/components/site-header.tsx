"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "@/components/account-menu";
import { AppNav } from "@/components/app-nav";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useSession } from "@/lib/auth-client";

const HEADER_LINKS = [
  { href: "/dashboard", label: "Dashboard", requiresAuth: true },
  { href: "/ideas", label: "Ideas", requiresAuth: true },
  { href: "/learning", label: "Learning", requiresAuth: true },
  { href: "/pricing", label: "Pricing", requiresAuth: false },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  // Signed out, the header only links to pages a visitor can actually reach.
  const links = session?.user
    ? HEADER_LINKS
    : HEADER_LINKS.filter((item) => !item.requiresAuth);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="WEALTHOS home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald/15 ring-1 ring-emerald/30">
            <Sparkles className="h-4 w-4 text-emerald-300" aria-hidden />
          </span>
          <span className="text-sm font-semibold tracking-[0.2em] text-foreground">
            WEALTHOS
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <AccountMenu />
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label={open ? "Close menu" : "Open menu"}
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 border-border bg-sidebar p-0">
              <div className="flex h-16 items-center gap-2.5 border-b border-border px-4">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald/15 ring-1 ring-emerald/30">
                  <Sparkles className="h-4 w-4 text-emerald-300" aria-hidden />
                </span>
                <span className="text-sm font-semibold tracking-[0.2em]">WEALTHOS</span>
              </div>
              <div className="p-3">
                <AppNav onNavigate={() => setOpen(false)} />
              </div>
              <div className="border-t border-border p-3 sm:hidden">
                <AccountMenu />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
