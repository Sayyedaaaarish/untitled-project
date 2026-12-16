import { ForgotPasswordForm } from "./forgot-password-form";
import { emailProviderConfigured } from "@/lib/email";

export default function ForgotPasswordPage() {
  // Server-side check: the provider is read from the environment, so the form
  // never claims to have sent an email when nothing can deliver it.
  const emailConfigured = emailProviderConfigured();
  return <ForgotPasswordForm emailConfigured={emailConfigured} />;
}
