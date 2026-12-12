import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  return <ForgotPasswordForm emailConfigured={emailConfigured} />;
}
