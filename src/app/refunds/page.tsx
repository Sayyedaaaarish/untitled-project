import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Refund Policy | WEALTHOS",
  description:
    "How refunds work for WEALTHOS digital products and plans, including the current private beta where no payments are taken.",
  alternates: { canonical: "/refunds" },
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "During the private beta",
    body: [
      "No real payments are taken while WEALTHOS is in private beta. Paid plans are not open for purchase and no card can be charged, so there is nothing to refund. Any checkout you can see in the product is a clearly labelled internal test transaction that moves no money and grants no paid plan.",
    ],
  },
  {
    heading: "What a refund covers once paid plans open",
    body: [
      "WEALTHOS sells digital products and a software subscription. Because both are delivered instantly and cannot be returned physically, a refund can only be given for money that was actually taken and for a product that was not delivered or is not working as described.",
      "To request a refund, contact us through the contact page with the email address on your account and the reason for the request. We will confirm what we can refund and complete it through the same payment provider you paid with.",
    ],
  },
  {
    heading: "What is not refundable",
    body: [
      "Digital products and subscriptions that you have downloaded, generated, published or otherwise used cannot be refunded, because the work has already been delivered to you.",
      "Partial refunds may be granted where a plan was charged but a material part of it was never delivered, or where a charge was taken in error.",
    ],
  },
  {
    heading: "How long a refund takes",
    body: [
      "Once a refund is approved, it is sent back through the payment provider. The time it takes to appear on your statement depends on your bank, not on us. We will confirm the reference number as soon as the refund has been submitted.",
    ],
  },
  {
    heading: "Chargebacks",
    body: [
      "If you believe you were charged in error, contact us first. We can usually resolve it faster than a dispute. We would rather sort it out directly than have a chargeback raised against the account.",
    ],
  },
];

export default function RefundsPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Refund policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: 25 December 2026</p>
          <p className="text-muted-foreground">
            This policy covers refunds for WEALTHOS digital products and paid plans.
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
            To raise a request, use the{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact page
            </Link>
            .
          </p>
          <p>
            The rules for using the service are in the{" "}
            <Link href="/terms" className="underline underline-offset-4">
              terms of service
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
