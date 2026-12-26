import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Cancellation Policy | WEALTHOS",
  description:
    "How to cancel a WEALTHOS subscription, what happens to your data, and how digital products are handled.",
  alternates: { canonical: "/cancellations" },
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "During the private beta",
    body: [
      "No paid plan is active while WEALTHOS is in private beta, so there is nothing to cancel and no card is charged. You can close your account at any time, and that closes the subscription to the service with it.",
    ],
  },
  {
    heading: "Cancelling a paid plan",
    body: [
      "If you have a paid plan, you can cancel it from the plan page in your account. Cancellation stops the next renewal from being taken. It does not remove the plan you already paid for: you keep access until the end of the period you have already paid for.",
      "You can also ask us to cancel by using the contact page. We will confirm when it is done.",
    ],
  },
  {
    heading: "What happens to your account",
    body: [
      "Cancelling a plan closes your access to that plan. It does not delete your account or your saved work. Your projects, plans, products, pages, figures and learning progress stay in your account so you can return to them.",
      "If you want your account and its data removed as well, ask us to delete it. The privacy policy explains what we keep and why.",
    ],
  },
  {
    heading: "Digital products",
    body: [
      "One-time digital products such as document template packs are delivered to you straight away and are not a recurring subscription, so they cannot be cancelled. They are covered by the refund policy instead.",
    ],
  },
];

export default function CancellationsPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">
            Cancellation policy
          </h1>
          <p className="text-sm text-muted-foreground">Last updated: 25 December 2026</p>
          <p className="text-muted-foreground">
            How to cancel a WEALTHOS plan, and what happens to your account and data.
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
            To close your account, use the{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact page
            </Link>
            .
          </p>
          <p>
            Refunds are covered by the{" "}
            <Link href="/refunds" className="underline underline-offset-4">
              refund policy
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
