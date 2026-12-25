import type { Metadata } from "next";
import { ForgotPasswordForm } from "./forgot-password-form";
import { emailProviderConfigured } from "@/lib/email";

export const metadata: Metadata = {
  title: "Reset your password | WEALTHOS",
  description:
    "Request a secure, single-use link to set a new WEALTHOS password. The link expires after one hour.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  // Server-side check: the provider is read from the environment, so the form
  // never claims to have sent an email when nothing can deliver it.
  const emailConfigured = emailProviderConfigured();
  return <ForgotPasswordForm emailConfigured={emailConfigured} />;
}
