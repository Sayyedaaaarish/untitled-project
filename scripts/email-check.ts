/**
 * Email provider check.
 *
 * Sends one real test email through the exact code path the app uses, and
 * reports what happened. Safe to run in the Railway deployment:
 *
 *   bun run email:check -- you@example.com
 *
 * It also checks the sending domain against the Resend account, so a missing
 * domain verification is reported before anything is sent.
 *
 * It never prints API keys or SMTP passwords.
 */
import {
  emailFromAddress,
  emailProvider,
  emailProviderLabel,
  liveOrigin,
  sendEmail,
  senderDomainStatus,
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
  console.log(`origin:   ${liveOrigin() ?? "(not set — links will use the request origin)"}`);

  if (provider === "none") {
    console.error(
      "No email provider configured. Set RESEND_API_KEY (Resend) or SMTP_HOST/SMTP_USER/SMTP_PASS (SMTP).",
    );
    process.exit(1);
  }

  const domain = await senderDomainStatus();
  console.log(`domain:   ${domain.domain ?? "unknown"} — ${domain.detail}`);
  if (domain.verified === false) {
    console.error("result:   not sent — the sending domain is not verified.");
    process.exit(1);
  }

  const result = await sendEmail({
    to,
    subject: "WEALTHOS email check",
    html: `<!doctype html><html><body style="margin:0;padding:24px;background:#F1F5FA;font-family:ui-sans-serif,system-ui,sans-serif;color:#101828;"><table role="presentation" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E3EAF2;border-radius:16px;padding:32px;"><tr><td style="font-size:12px;letter-spacing:0.24em;color:#2C7BD1;font-weight:700;">WEALTHOS</td></tr><tr><td style="padding-top:16px;font-size:22px;font-weight:600;">Your deployment can send email</td></tr><tr><td style="padding-top:12px;font-size:15px;line-height:1.6;color:#667085;">Password reset links will be delivered the same way. Sent ${new Date().toISOString()}.</td></tr></table></body></html>`,
    text: `Your WEALTHOS deployment can send email. Sent ${new Date().toISOString()}.`,
  });

  if (result.ok) {
    console.log("result:   sent");
    process.exit(0);
  }

  console.error(`result:   failed — ${result.error ?? "unknown error"}`);
  if (result.hint) console.error(`hint:     ${result.hint}`);
  process.exit(1);
}

main();
