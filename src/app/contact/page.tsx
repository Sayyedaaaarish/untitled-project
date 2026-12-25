import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Contact | WEALTHOS",
  description: "Contact the WEALTHOS beta team.",
};

export default function ContactPage() {
  return (
    <div className="page-enter min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Contact us</h1>
          <p className="text-muted-foreground">
            Questions about your account, the private beta, or how WEALTHOS handles your data, 
            send a message and the team will reply to the address you give us.
          </p>
        </div>
        <div className="mt-8">
          <ContactForm />
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          We use your message only to reply to you. See the{" "}
          <a href="/privacy" className="underline underline-offset-4">
            privacy policy
          </a>{" "}
          for what we collect.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
