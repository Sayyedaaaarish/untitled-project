"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AppNav } from "@/components/app-nav";

/**
 * The navigation drawer for phones and small tablets.
 *
 * The sidebar is hidden below the large breakpoint, so without this an
 * authenticated user on a phone would have no way to reach any of the tools.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 border-border bg-sidebar p-0">
        <div className="border-b border-border px-4 py-3">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="text-sm font-extrabold tracking-[0.24em]"
          >
            WEALTHOS
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <AppNav onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
