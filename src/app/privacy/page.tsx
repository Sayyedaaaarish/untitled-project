import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Privacy Policy | WEALTHOS",
  description: "What WEALTHOS collects, why, and how to reach us.",
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "What WEALTHOS is",
    body: [
      "WEALTHOS is a private beta product for people planning and building a business. During the beta, WEALTHOS is run as a preview: features and behaviour can change, and some parts are not finished.",
    ],
  },
  {
    heading: "What we collect",
    body: [
      "Account details: your name, email address, a hashed password, and your onboarding answers (what you are building towards, your current stage, your first focus area and an optional monthly revenue target).",
      "Your workspace: the ideas, business plans, products, landing pages, marketing kits, transactions, projections, targets, assistant conversations and learning progress you create. Each of these is linked to your account and visible only to you.",
      "Beta reports: feedback, bug reports and contact messages you send us. Bug and feedback reports include the page you were on. Contact messages include the email address you give us so we can reply.",
      "Technical details: session records and the IP address and browser information stored with a login session, plus entries in our database required to operate your account.",
      "We do not ask for, and you must not enter, card numbers, CVV codes, UPI PINs or bank credentials anywhere in WEALTHOS.",
    ],
  },
  {
    heading: "Payments during the beta",
    body: [
      "No real payments are taken during the private beta. Paid plans are not open for purchase and no card can be charged. The only checkout that exists is a clearly labelled internal test transaction used by our own developers; it moves no money, grants no paid plan, and is not a receipt for a real purchase. WEALTHOS never stores full payment credentials.",
    ],
  },
  {
    heading: "How we use your data",
    body: [
      "To run your account and show you your own data, to keep WEALTHOS secure, to reply to your support messages, and to understand what to improve during the beta. We do not sell your personal information.",
      "Machine-generated content in WEALTHOS is produced by third-party AI services using only the prompts you provide. Review anything before you act on it.",
    ],
  },
  {
    heading: "Who processes your data",
    body: [
      "Our database provider (Neon) stores your account and workspace data. Our email provider (Resend) delivers account and password-reset emails. Our AI providers generate ideas, plans, products, landing pages, marketing kits and assistant answers. Payment processing, if and when it is enabled, is handled by Razorpay on its own terms.",
    ],
  },
  {
    heading: "How long we keep it",
    body: [
      "We keep your account and workspace data while you use the beta. When you ask us to delete your account, we remove your personal data from our systems, except where we must keep a record to meet legal or security obligations.",
    ],
  },
  {
    heading: "Your choices and rights",
    body: [
      "You can see and change your profile, your onboarding answers and everything you have saved at any time from your account. You can close your beta account and request deletion by writing to us through the contact page; we will confirm once it is done.",
      "If you are in a jurisdiction that gives you rights over your personal information (such as access, correction, deletion or portability), contact us and we will action your request.",
    ],
  },
  {
    heading: "Security",
    body: [
      "Passwords are hashed, sessions expire, pages and API routes are protected per account, and every user's projects are isolated from every other user's. No system is perfectly secure, so please report anything you think is wrong through the bug report form.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "We will update this page when our practices change and change the date below. Continuing to use WEALTHOS after an update means the updated policy applies.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Privacy policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: 12 December 2026</p>
          <p className="text-muted-foreground">
            This policy explains how the WEALTHOS private beta handles your information.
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
            Questions about this policy? Use the{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact page
            </Link>
            .
          </p>
          <p>
            Our other terms are in the{" "}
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
