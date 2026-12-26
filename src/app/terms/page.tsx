import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Terms of Service | WEALTHOS",
  description: "The terms that apply while you use the WEALTHOS private beta.",
};

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "About the beta",
    body: [
      "WEALTHOS is a private beta product. By creating an account you agree to these terms. Beta software is a work in progress: we may change, limit or withdraw features at any time, and we may end the beta or close individual accounts.",
      "Access is for you alone. Give your password to nobody, and let us know straight away if you think someone else has used your account.",
    ],
  },
  {
    heading: "Your account and content",
    body: [
      "You keep ownership of what you put into WEALTHOS: your projects, plans, products, pages, finances and notes. You give us the limited permission needed to store, process and show that content back to you and to operate the service.",
      "You are responsible for what you create and for having the rights to it. Do not use WEALTHOS for anything unlawful, and do not attempt to reach another user's data, probe the service for weaknesses, or abuse the AI features.",
    ],
  },
  {
    heading: "Payments in the beta",
    body: [
      "No real payment is taken during the private beta. Paid plans are not open for purchase and no card can be charged. Any checkout our own developers use internally is a clearly labelled test transaction: it moves no money, creates no charge on your card or bank account, and does not entitle anyone to a paid plan.",
      "If paid plans are enabled later, they will be billed through a named payment provider on the terms they present at checkout, and only then will a purchase become real.",
    ],
  },
  {
    heading: "AI output",
    body: [
      "WEALTHOS produces suggestions using third-party AI services. Their output can be wrong, generic or misleading, and it is not financial, legal, tax or investment advice. Check anything important before you rely on it or act on it, and you are responsible for your own decisions.",
    ],
  },
  {
    heading: "Availability and support",
    body: [
      "We aim to keep the beta available and working, but we do not guarantee uptime, uninterrupted access, or that any feature will stay the same. We may limit access or usage to keep the service safe for everyone.",
    ],
  },
  {
    heading: "Ending your use",
    body: [
      "You can stop using WEALTHOS at any time and ask us to delete your account through the contact page. We may suspend or close an account that breaks these terms, abuses the service, or creates a security or legal risk.",
    ],
  },
  {
    heading: "Liability",
    body: [
      "The beta is provided as it is. To the fullest extent the law allows, we are not liable for lost profits, lost data, or indirect losses arising from your use of WEALTHOS, and our total liability to you is limited to the amount you paid us, which is zero during the free beta. Nothing here limits liability that cannot lawfully be limited.",
    ],
  },
  {
    heading: "Changes",
    body: [
      "We may update these terms as the beta evolves. If a change is significant, we will mention it in the product. Continuing to use WEALTHOS after the change means you accept it.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Terms of service</h1>
          <p className="text-sm text-muted-foreground">Last updated: 12 December 2026</p>
          <p className="text-muted-foreground">
            These terms apply to your use of the WEALTHOS private beta.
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
            Questions about these terms? Use the{" "}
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
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
