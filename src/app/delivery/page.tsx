import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Digital Delivery | WEALTHOS",
  description:
    "How WEALTHOS delivers its digital products and services, what happens after purchase, and what is not shipped.",
  alternates: { canonical: "/delivery" },
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "Everything WEALTHOS delivers is digital",
    body: [
      "WEALTHOS is a software service. We do not ship physical goods, so there is no postage, no courier and no delivery address on an order.",
      "When a purchase is confirmed, access is granted to the account that made the purchase, and any one-time digital product is made available in the same account. Nothing is sent to a postal address.",
    ],
  },
  {
    heading: "When you get access",
    body: [
      "A subscription becomes active as soon as the payment provider confirms the payment on the server. Access is tied to the account you used, so sign in with the same email address you purchased with.",
      "A one-time digital product, such as a document template pack, is available to download from your account straight after the payment is confirmed. If it is not there, check that you are signed in with the correct email address, and then use the contact page.",
    ],
  },
  {
    heading: "Files you can open",
    body: [
      "Digital products are supplied in formats you can open and edit yourself, so you are not tied to us to keep using them.",
      "WEALTHOS is responsible for the product working as described on this page and in the terms of service. We are not responsible for what you build with it, or for the outcome of using it.",
    ],
  },
  {
    heading: "If something does not arrive",
    body: [
      "If a purchase is confirmed but you cannot see the product, use the contact page with the email address on your account. We will check the order and send it to the account that paid.",
      "Because delivery is immediate and digital, a refund is only available where the product was not delivered at all or is not working as described. The refund policy explains how to request one.",
    ],
  },
];

export default function DeliveryPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">
            Digital delivery
          </h1>
          <p className="text-sm text-muted-foreground">Last updated: 25 December 2026</p>
          <p className="text-muted-foreground">
            How WEALTHOS delivers its products and services, and what happens after a
            purchase is confirmed.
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
            Questions about an order? Use the{" "}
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
