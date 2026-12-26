import Link from "next/link";
import { Sparkles } from "lucide-react";

const FOOTER_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/learning", label: "Learning center" },
  { href: "/feedback", label: "Feedback & bugs" },
  { href: "/contact", label: "Contact" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of service" },
  { href: "/refunds", label: "Refund policy" },
  { href: "/cancellations", label: "Cancellation policy" },
  { href: "/delivery", label: "Digital delivery" },
  { href: "/cookies", label: "Cookie policy" },
];

/** The current year, so the copyright line never goes stale. */
const YEAR = new Date().getFullYear();

/** Shared footer for every public page, with the legal links always reachable. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-muted-foreground sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="group flex items-center gap-2.5"
            aria-label="WEALTHOS home"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ice/15 ring-1 ring-ice/30 transition-transform duration-300 group-hover:scale-105">
              <Sparkles className="h-4 w-4 text-ice-700" aria-hidden />
            </span>
            <span className="text-xs font-semibold tracking-[0.2em] text-foreground">
              WEALTHOS
            </span>
          </Link>

          <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Link href="/auth/sign-in" className="transition-colors hover:text-foreground">
              Sign in
            </Link>
            <Link href="/auth/sign-up" className="transition-colors hover:text-foreground">
              Create account
            </Link>
          </nav>
        </div>

        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legal">
          {LEGAL_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs text-muted-foreground/80 transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <p className="text-xs text-muted-foreground/80">
          Private beta. No card can be charged while paid plans are closed.
        </p>

        <p className="text-xs text-muted-foreground/80">
          © {YEAR} WEALTHOS. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
