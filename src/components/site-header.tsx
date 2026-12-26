"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "@/components/account-menu";
import { AppNav } from "@/components/app-nav";
import { AnimatedNav } from "@/components/motion/animated-nav";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useSession } from "@/lib/auth-client";

const HEADER_LINKS = [
  { href: "/dashboard", label: "Dashboard", requiresAuth: true },
  { href: "/ideas", label: "Ideas", requiresAuth: true },
  { href: "/learning", label: "Learning", requiresAuth: true },
  { href: "/pricing", label: "Pricing", requiresAuth: false },
];

/**
 * Public pages a signed-out visitor can reach from the phone menu.
 *
 * Without these the drawer only offered Pricing, which made the mobile header
 * look broken on every public page.
 */
const PUBLIC_MOBILE_LINKS = [
  { href: "/#tools", label: "The tools" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/learning", label: "Learning center" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  // Signed out, the header only links to pages a visitor can actually reach.
  const links = session?.user
    ? HEADER_LINKS
    : HEADER_LINKS.filter((item) => !item.requiresAuth);
  const signedIn = Boolean(session?.user);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="WEALTHOS home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ice/15 ring-1 ring-ice/30 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
            <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
          </span>
          <span className="text-sm font-extrabold tracking-[0.24em] text-foreground">
            WEALTHOS
          </span>
        </Link>

        <AnimatedNav links={links} />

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
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5"
                  aria-label="WEALTHOS home"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-ice/15 ring-1 ring-ice/30">
                    <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
                  </span>
                  <span className="text-sm font-extrabold tracking-[0.24em]">WEALTHOS</span>
                </Link>
              </div>

              {signedIn ? (
                <div className="flex-1 overflow-y-auto p-3">
                  <AppNav onNavigate={() => setOpen(false)} />
                </div>
              ) : (
                <nav className="flex-1 overflow-y-auto p-3" aria-label="Main">
                  <ul className="flex flex-col gap-1">
                    {PUBLIC_MOBILE_LINKS.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="flex items-center rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              <div className="border-t border-border p-3">
                <AccountMenu />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
