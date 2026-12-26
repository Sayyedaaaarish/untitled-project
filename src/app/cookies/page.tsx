import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Cookie Policy | WEALTHOS",
  description:
    "The cookies WEALTHOS uses, what each one does, and how to control them in your browser.",
  alternates: { canonical: "/cookies" },
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "What cookies are",
    body: [
      "A cookie is a small text file a website asks your browser to store, so it can remember something between page loads. WEALTHOS uses cookies and a small amount of similar browser storage for three purposes: keeping you signed in, remembering a guest's free AI usage, and remembering the page a protected link was heading to.",
    ],
  },
  {
    heading: "The cookies WEALTHOS sets",
    body: [
      "Session cookie: set when you sign in, used to keep you signed in and to identify which account every request belongs to. It expires when you sign out or when the session expires. It is marked HttpOnly, so page scripts cannot read it, and it is marked Secure on the live site so it is only sent over an encrypted connection.",
      "Guest usage cookie: set for a visitor who has not signed in and has used the free AI allowance. It records how many free runs have been used so the limit works. It is signed so it cannot be edited, and it is deleted after 24 hours.",
      "Cookie preferences: if you dismiss the cookie notice, a cookie remembers that choice so the notice is not shown on every page.",
    ],
  },
  {
    heading: "Cookies we do not set",
    body: [
      "WEALTHOS does not use advertising cookies, does not build a profile of you for marketing, and does not sell or share data about your browsing with advertising networks.",
    ],
  },
  {
    heading: "Controlling cookies",
    body: [
      "Every browser lets you see, block and delete cookies. Blocking cookies will stop you signing in, because the session cookie cannot be stored. If you clear cookies you will be signed out and any unsaved work on the current page is lost, so sign in again afterwards.",
      "If you are in a jurisdiction that requires us to ask before storing cookies, the notice on this site will let you make that choice before anything is stored.",
    ],
  },
  {
    heading: "More detail",
    body: [
      "The privacy policy explains what information WEALTHOS collects and which service providers process it. This page only covers what is stored in your browser.",
    ],
  },
];

export default function CookiesPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Cookie policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: 25 December 2026</p>
          <p className="text-muted-foreground">
            The cookies WEALTHOS uses, what each one does, and how to control them.
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {SECTIONS.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-lg font-semibold tracking-tight">{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-10 space-y-2 text-sm text-muted-foreground">
          <p>
            How WEALTHOS handles your information is covered in the{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
