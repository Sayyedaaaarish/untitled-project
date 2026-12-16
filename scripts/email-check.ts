/**
 * Email provider check.
 *
 * Sends one real test email through the exact code path the app uses, and
 * reports what happened. Safe to run in the Railway deployment:
 *
 *   bun run email:check -- you@example.com
 *
 * It never prints API keys or SMTP passwords.
 */
import {
  emailFromAddress,
  emailProvider,
  emailProviderLabel,
  sendEmail,
} from "../src/lib/email-core";

async function main() {
  const to = process.argv[2];
  if (!to) {
    console.error("Usage: bun run email:check -- you@example.com");
    process.exit(1);
  }

  const provider = emailProvider();
  console.log(`provider: ${emailProviderLabel()}`);
  console.log(`from:     ${emailFromAddress()}`);
  console.log(`to:       ${to}`);

  if (provider === "none") {
    console.error(
      "No email provider configured. Set RESEND_API_KEY (Resend) or SMTP_HOST/SMTP_USER/SMTP_PASS (SMTP).",
    );
    process.exit(1);
  }

  const result = await sendEmail({
    to,
    subject: "WEALTHOS email check",
    html: `<p>Your WEALTHOS deployment can send email.</p><p>Sent ${new Date().toISOString()}.</p>`,
    text: `Your WEALTHOS deployment can send email. Sent ${new Date().toISOString()}.`,
  });

  if (result.ok) {
    console.log("result:   sent");
    process.exit(0);
  }

  console.error(`result:   failed — ${result.error ?? "unknown error"}`);
  process.exit(1);
}

main();
