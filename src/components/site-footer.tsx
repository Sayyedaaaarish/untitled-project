import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

const FOOTER_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/learning", label: "Learning center" },
  { href: "/feedback", label: "Feedback & bugs" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of service" },
];

/** Shared footer for every public page, with the legal links always reachable. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:px-6">
        <BrandLogo variant="lockup" className="h-14 w-auto" />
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
        </nav>
        <p className="text-xs text-muted-foreground/80">
          Private beta. Payments are simulated — no real charges are made during the beta.
        </p>
      </div>
    </footer>
  );
}
