import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "About WEALTHOS",
  description:
    "What WEALTHOS is, who builds it, and what it is designed to help you do: develop a business idea, plan it, and work towards your first sale.",
  alternates: { canonical: "/about" },
};

const CAPABILITIES: { heading: string; body: string }[] = [
  {
    heading: "Develop the idea",
    body: "Describe your skills, the time you have and the budget you can spend. The idea generator returns a business with target customers, pricing, competition and the first steps to launch, with costs and revenue stated as realistic estimates rather than promises.",
  },
  {
    heading: "Plan the business",
    body: "The business builder turns an idea into a written plan: a brand name, positioning, pricing tiers, unit economics and a week-by-week launch roadmap that stays consistent with the budget and hours you gave it.",
  },
  {
    heading: "Build the product and the page",
    body: "Product Studio produces the outline, sample chapter and cover copy for an ebook, template, planner or guide. Website Builder produces a landing page with headline, sections, FAQs and meta description, which you can publish to a live address and share.",
  },
  {
    heading: "Plan the launch",
    body: "Marketing Studio returns a channel strategy, social captions, ad copy, a video script and an email sequence for a first campaign, so the launch work is written down rather than improvised.",
  },
  {
    heading: "Record the real numbers",
    body: "The dashboard only ever shows figures you entered yourself: revenue, expenses, monthly targets and projections. Estimates are labelled as estimates and kept separate from actual entries. Nothing is simulated and no result is guaranteed.",
  },
  {
    heading: "Keep the next step clear",
    body: "The Command Center reads your own saved work and shows where you are in the journey from first idea to first sale, what you have already produced, and what to do next.",
  },
];

const PRINCIPLES: { heading: string; body: string }[] = [
  {
    heading: "Honest numbers",
    body: "Every figure on WEALTHOS comes from a record you made. There are no invented revenue figures, no sample customers and no marketing numbers.",
  },
  {
    heading: "Suggestions, not advice",
    body: "The AI output is a starting point written for your inputs. It can be wrong. Check anything you rely on before you act on it.",
  },
  {
    heading: "Your data belongs to you",
    body: "Your projects, plans, products, pages and figures are yours. You can see, change and delete them, and you can ask us to close your account.",
  },
  {
    heading: "No promises of returns",
    body: "WEALTHOS helps you plan and prepare. It does not guarantee revenue, profit or any financial outcome.",
  },
];

export default function AboutPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-[0.24em] text-ice-700">ABOUT</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            A workspace for turning a business idea into a first sale
          </h1>
          <p className="text-muted-foreground">
            WEALTHOS is a business building platform. It brings the work of starting a
            business into one place: finding an idea that fits your time and money, writing
            the plan, building the product, publishing the page, planning the launch, and
            recording the money as it moves.
          </p>
          <p className="text-muted-foreground">
            It is currently a private beta. Some parts are still being built, and we may
            change or withdraw features while the beta runs.
          </p>
        </div>

        <section className="mt-12 space-y-8">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            What the platform actually does
          </h2>
          <div className="space-y-7">
            {CAPABILITIES.map((item) => (
              <div key={item.heading} className="space-y-2">
                <h3 className="text-base font-semibold tracking-tight">{item.heading}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 space-y-8">
          <h2 className="font-display text-2xl font-semibold tracking-tight">
            How we build it
          </h2>
          <div className="space-y-7">
            {PRINCIPLES.map((item) => (
              <div key={item.heading} className="space-y-2">
                <h3 className="text-base font-semibold tracking-tight">{item.heading}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-12 space-y-2 text-sm text-muted-foreground">
          <p>
            Questions about WEALTHOS? Use the{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact page
            </Link>
            .
          </p>
          <p>
            How we handle your data is covered in the{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              privacy policy
            </Link>
            , and the rules for using the service are in the{" "}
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
