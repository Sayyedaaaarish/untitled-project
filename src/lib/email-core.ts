import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  /** The action link. Logged whenever the email cannot be delivered. */
  linkUrl?: string;
};

export type EmailProvider = "resend" | "smtp" | "none";

export type EmailResult = {
  ok: boolean;
  provider: EmailProvider;
  /** Short, safe-to-log reason for a failed send. Never contains credentials. */
  error?: string;
};

/**
 * The transactional email provider this deployment uses.
 *
 * WEALTHOS supports two providers, picked from the environment:
 * - `RESEND_API_KEY` -> Resend HTTP API
 * - `SMTP_HOST` (+ optional SMTP_USER / SMTP_PASS) -> any SMTP server
 *
 * When neither is configured no email is ever sent, and the auth features that
 * depend on delivery stay switched off so nobody is locked out of an email
 * they can never receive.
 */
export function emailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (process.env.SMTP_HOST?.trim()) return "smtp";
  return "none";
}

/** True when a transactional email provider is configured. */
export function emailProviderConfigured(): boolean {
  return emailProvider() !== "none";
}

/** Human readable provider name, used in the admin diagnostics. */
export function emailProviderLabel(): string {
  switch (emailProvider()) {
    case "resend":
      return "Resend";
    case "smtp":
      return `SMTP (${process.env.SMTP_HOST})`;
    default:
      return "none";
  }
}

/** The `From` header address. Falls back to a provider-appropriate default. */
export function emailFromAddress(): string {
  const explicit = process.env.EMAIL_FROM?.trim();
  if (explicit) return explicit;
  if (emailProvider() === "smtp") {
    const user = process.env.SMTP_USER?.trim();
    return `WEALTHOS <${user && user.includes("@") ? user : `noreply@${process.env.SMTP_HOST}`}>`;
  }
  return "WEALTHOS <onboarding@resend.dev>";
}

/**
 * The public origin of the deployed app, e.g. https://wealthos.up.railway.app.
 *
 * Used so password-reset and verification links always point at the live
 * WEALTHOS domain, never at a local dev server or a preview host.
 */
export function liveOrigin(): string | null {
  const raw =
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.PUBLIC_APP_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

/**
 * Rewrites a link so it uses the live origin when one is configured.
 * The path, query and token are preserved exactly.
 */
export function withLiveOrigin(url: string): string {
  const origin = liveOrigin();
  if (!origin) return url;
  try {
    const parsed = new URL(url);
    const live = new URL(origin);
    parsed.protocol = live.protocol;
    parsed.host = live.host;
    return parsed.toString();
  } catch {
    return url;
  }
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";

type Outcome = { ok: boolean; error?: string; at: number };
const outcomes = new Map<string, Outcome>();

/**
 * Records the result of the last send attempt for an address.
 *
 * The password-reset route uses this to tell the user the truth when delivery
 * fails, instead of pretending an email was sent.
 */
export function recordEmailOutcome(to: string, result: EmailResult): void {
  outcomes.set(to.trim().toLowerCase(), {
    ok: result.ok,
    error: result.error,
    at: Date.now(),
  });
}

/** The recorded outcome for an address, if it is still fresh (60s). */
export function getEmailOutcome(to: string): Outcome | undefined {
  const result = outcomes.get(to.trim().toLowerCase());
  if (!result) return undefined;
  if (Date.now() - result.at > 60_000) return undefined;
  return result;
}

let smtpTransport: Transporter | null = null;

function getSmtpTransport(): Transporter {
  if (smtpTransport) return smtpTransport;
  const port = Number(process.env.SMTP_PORT ?? 587);
  smtpTransport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
      : undefined,
  });
  return smtpTransport;
}

/**
 * Sends a transactional email.
 *
 * Never throws: a failed email must not break the auth flow that triggered it.
 * The caller decides whether a failure should be surfaced to the user.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  linkUrl,
}: EmailMessage): Promise<EmailResult> {
  const provider = emailProvider();

  if (provider === "none") {
    console.info(
      `[wealthos] email not sent (no RESEND_API_KEY and no SMTP_HOST) — to: ${to}, subject: ${subject}`,
    );
    if (linkUrl) console.info(`[wealthos] link for ${to}: ${linkUrl}`);
    const result: EmailResult = { ok: false, provider, error: "No email provider configured" };
    recordEmailOutcome(to, result);
    return result;
  }

  try {
    if (provider === "resend") {
      const res = await fetch(RESEND_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: emailFromAddress(),
          to: [to],
          subject,
          html,
          text,
        }),
      });
      if (!res.ok) {
        const body = (await res.text()).slice(0, 300);
        console.error("[wealthos] email send failed", res.status, body);
        if (linkUrl) console.info(`[wealthos] link for ${to}: ${linkUrl}`);
        const result: EmailResult = {
          ok: false,
          provider,
          error: `Provider rejected the email (HTTP ${res.status})`,
        };
        recordEmailOutcome(to, result);
        return result;
      }
      const result: EmailResult = { ok: true, provider };
      recordEmailOutcome(to, result);
      return result;
    }

    await getSmtpTransport().sendMail({
      from: emailFromAddress(),
      to,
      subject,
      html,
      text,
    });
    const result: EmailResult = { ok: true, provider };
    recordEmailOutcome(to, result);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[wealthos] email send error", message);
    if (linkUrl) console.info(`[wealthos] link for ${to}: ${linkUrl}`);
    const result: EmailResult = { ok: false, provider, error: message.slice(0, 300) };
    recordEmailOutcome(to, result);
    return result;
  }
}

/**
 * Builds the simple email body used by every auth email: a heading, one
 * sentence and a button linking to the action.
 */
export function authEmail({
  heading,
  sentence,
  url,
  action,
}: {
  heading: string;
  sentence: string;
  url: string;
  action: string;
}): { html: string; text: string } {
  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0b0b0f;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:#e6e6ea;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#141419;border:1px solid #26262d;border-radius:14px;padding:32px;">
      <tr>
        <td style="font-size:13px;letter-spacing:0.2em;color:#10b981;font-weight:600;">WEALTHOS</td>
      </tr>
      <tr>
        <td style="padding-top:16px;font-size:22px;font-weight:600;color:#fafafa;">${heading}</td>
      </tr>
      <tr>
        <td style="padding-top:12px;font-size:15px;line-height:1.6;color:#a1a1aa;">${sentence}</td>
      </tr>
      <tr>
        <td style="padding-top:24px;">
          <a href="${url}" style="display:inline-block;background:#10b981;color:#052e16;text-decoration:none;font-size:15px;font-weight:600;padding:12px 22px;border-radius:10px;">${action}</a>
        </td>
      </tr>
      <tr>
        <td style="padding-top:24px;font-size:12px;line-height:1.6;color:#6b6b74;">
          This link is unique to you and expires in one hour. If the button does not work, copy this link into your browser:<br />
          <a href="${url}" style="color:#10b981;word-break:break-all;">${url}</a>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = `${heading}\n\n${sentence}\n\n${action}: ${url}\n\nThis link is unique to you and expires in one hour.\n`;

  return { html, text };
}

/**
 * Prints the action link to the server log when no email provider is
 * configured, so a developer can still complete the flow locally.
 */
export function logEmailFallback(kind: string, to: string, url: string): void {
  if (emailProviderConfigured()) return;
  console.info(`[wealthos] ${kind} link for ${to}: ${url}`);
}
