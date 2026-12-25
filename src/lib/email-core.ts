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
  /**
   * A short, actionable instruction for a human, when the failure is a
   * configuration problem rather than a transient one (for example an
   * unverified sending domain).
   */
  hint?: string;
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
 * The origin the current request actually arrived on.
 *
 * Railway (and every reverse proxy) terminates TLS upstream, so the host and
 * protocol of the live site are only visible in the forwarded headers. This is
 * used as the fallback when no explicit public URL is configured, so a reset
 * link still points at the domain the person actually used.
 */
export function originFromHeaders(headers: Headers): string | null {
  const forwardedHost = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || headers.get("host")?.trim();
  if (!host) return null;
  const forwardedProto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])/.test(host);
  const protocol = forwardedProto || (isLocal ? "http" : "https");
  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return null;
  }
}

/**
 * The origin a password-reset link should use.
 *
 * The explicitly configured public URL always wins. Otherwise the origin the
 * request came in on is used, so a deployment without `BETTER_AUTH_URL` still
 * produces working links.
 */
export function resetOrigin(headers?: Headers): string | null {
  return liveOrigin() ?? (headers ? originFromHeaders(headers) : null);
}

/**
 * Rewrites a link so it uses the live origin when one is configured.
 * The path, query and token are preserved exactly.
 */
export function withLiveOrigin(url: string, fallbackOrigin?: string | null): string {
  const origin = liveOrigin() ?? fallbackOrigin ?? null;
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

/**
 * Removes the secret part of a link before it is written to a log.
 *
 * Reset links carry a token that is valid for one hour, so a log line is
 * treated as a place the token must never appear in.
 */
export function redactLink(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.search = "";
    parsed.hash = "";
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return "[link]";
  }
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const RESEND_DOMAINS_ENDPOINT = "https://api.resend.com/domains";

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
      `[wealthos] email not sent (no RESEND_API_KEY and no SMTP_HOST), to: ${to}, subject: ${subject}`,
    );
    if (linkUrl) console.info(`[wealthos] link for ${to}: ${redactLink(linkUrl)}`);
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
        const body = (await res.text()).slice(0, 500);
        console.error("[wealthos] email send failed", res.status, body);
        if (linkUrl) console.info(`[wealthos] link for ${to}: ${redactLink(linkUrl)}`);
        const result: EmailResult = {
          ok: false,
          provider,
          error: `Provider rejected the email (HTTP ${res.status})`,
          ...resendErrorHint(body),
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
    if (linkUrl) console.info(`[wealthos] link for ${to}: ${redactLink(linkUrl)}`);
    const result: EmailResult = { ok: false, provider, error: message.slice(0, 300) };
    recordEmailOutcome(to, result);
    return result;
  }
}

/**
 * Turns a Resend error body into an instruction a human can act on.
 *
 * The most common real failure is a sending domain that has not been verified
 * in the Resend dashboard yet. Without this the operator only sees a bare HTTP
 * status and has to guess.
 */
function resendErrorHint(body: string): { hint?: string } {
  const text = body.toLowerCase();
  if (text.includes("not verified") || text.includes("domain is not verified")) {
    return {
      hint:
        "The sending domain is not verified in Resend yet. Verify it in the Resend dashboard (Domains) or set EMAIL_FROM to an address on a verified domain.",
    };
  }
  if (text.includes("invalid api key") || text.includes("unauthorized")) {
    return {
      hint: "Resend rejected the API key. Check that RESEND_API_KEY is the current key for this account.",
    };
  }
  if (text.includes("not allowed to send")) {
    return {
      hint:
        "This Resend account cannot send to that address yet. Send to the account owner's address to confirm delivery, then finish domain verification.",
    };
  }
  if (text.includes("invalid_from")) {
    return {
      hint: "The From address is not one Resend can send from. Check the EMAIL_FROM value.",
    };
  }
  return {};
}

export type ResendDomain = {
  id: string;
  name: string;
  status: string;
  /** Resend reports "verified" only once DNS records are in place. */
  verified: boolean;
  region?: string;
};

/**
 * Lists the sending domains on the Resend account.
 *
 * Used to check that the configured `EMAIL_FROM` is on a domain that has
 * actually been verified, before telling anyone a reset email is on its way.
 */
export async function resendDomains(): Promise<{
  ok: boolean;
  domains: ResendDomain[];
  error?: string;
}> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return { ok: false, domains: [], error: "RESEND_API_KEY is not set" };

  try {
    const res = await fetch(RESEND_DOMAINS_ENDPOINT, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) {
      const body = (await res.text()).slice(0, 300);
      return { ok: false, domains: [], error: `Resend domains request failed (HTTP ${res.status})` };
    }
    const payload = (await res.json()) as {
      data?: {
        id?: string;
        name?: string;
        status?: string;
        region?: string;
        records?: { type?: string; status?: string }[];
      }[];
    };
    const domains = (payload.data ?? []).map((domain) => {
      const dnsOk = (domain.records ?? []).every(
        (record) => !record.status || record.status === "verified",
      );
      const status = (domain.status ?? "").toLowerCase();
      return {
        id: domain.id ?? "",
        name: domain.name ?? "",
        status: domain.status ?? "",
        verified: status === "verified" && dnsOk,
        region: domain.region,
      };
    });
    return { ok: true, domains };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, domains: [], error: message.slice(0, 200) };
  }
}

/**
 * The domain part of the configured From address.
 */
export function senderDomain(): string | null {
  const from = emailFromAddress();
  const match = from.match(/@([A-Za-z0-9.-]+)/);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Checks the sending domain against the Resend account.
 *
 * Returns the verification state so the admin panel and the diagnostics script
 * can tell the operator exactly what is still missing.
 */
export async function senderDomainStatus(): Promise<{
  provider: EmailProvider;
  from: string;
  domain: string | null;
  verified: boolean | null;
  detail: string;
}> {
  const from = emailFromAddress();
  const domain = senderDomain();
  const provider = emailProvider();

  if (provider !== "resend") {
    return {
      provider,
      from,
      domain,
      verified: null,
      detail: provider === "smtp" ? "SMTP sends from any address the server can use." : "No email provider is configured.",
    };
  }

  // The Resend test domain only delivers to the account owner's own address.
  if (domain === "resend.dev") {
    return {
      provider,
      from,
      domain,
      verified: true,
      detail:
        "Using the Resend test address. It can only deliver to the Resend account owner's email address.",
    };
  }

  const { ok, domains, error } = await resendDomains();
  if (!ok) {
    return {
      provider,
      from,
      domain,
      verified: null,
      detail: error ?? "Could not read the Resend domain list.",
    };
  }
  const match = domains.find((item) => item.name.toLowerCase() === domain);
  if (!match) {
    return {
      provider,
      from,
      domain,
      verified: false,
      detail: `The domain ${domain} is not on this Resend account. Verify it in the Resend dashboard, or set EMAIL_FROM to a verified domain.`,
    };
  }
  return {
    provider,
    from,
    domain,
    verified: match.verified,
    detail: match.verified
      ? `${match.name} is verified and ready to send.`
      : `${match.name} is still ${match.status || "pending"}. Finish the DNS records in the Resend dashboard.`,
  };
}

/**
 * Builds the simple email body used by every auth email: a heading, one
 * sentence and a button linking to the action.
 *
 * The styling matches the Arctic White product: snow-white card, ice-blue
 * action, midnight navy text.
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
<html lang="en">
  <body style="margin:0;padding:24px;background:#F1F5FA;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:#101828;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E3EAF2;border-radius:16px;padding:36px;box-shadow:0 24px 60px -40px rgba(16,24,40,0.28);">
      <tr>
        <td style="font-size:12px;letter-spacing:0.24em;color:#2C7BD1;font-weight:700;">WEALTHOS</td>
      </tr>
      <tr>
        <td style="padding-top:18px;font-size:24px;line-height:1.25;font-weight:600;color:#101828;">${heading}</td>
      </tr>
      <tr>
        <td style="padding-top:12px;font-size:15px;line-height:1.65;color:#667085;">${sentence}</td>
      </tr>
      <tr>
        <td style="padding-top:26px;">
          <a href="${url}" style="display:inline-block;background:#80BFFF;color:#0B2B4A;text-decoration:none;font-size:15px;font-weight:600;padding:13px 24px;border-radius:12px;border:1px solid #9AD3FF;">${action}</a>
        </td>
      </tr>
      <tr>
        <td style="padding-top:26px;font-size:12px;line-height:1.65;color:#667085;">
          This link is unique to you, works once, and expires one hour after it is sent. If you did not ask for a password reset, you can ignore this email.<br />
          If the button does not work, copy this link into your browser:<br />
          <a href="${url}" style="color:#2C7BD1;word-break:break-all;">${url}</a>
        </td>
      </tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:16px auto 0;">
      <tr>
        <td style="text-align:center;font-size:11px;letter-spacing:0.14em;color:#98A2B3;">WEALTHOS · AI BUSINESS OPERATING SYSTEM</td>
      </tr>
    </table>
  </body>
</html>`;

  const text = `${heading}\n\n${sentence}\n\n${action}: ${url}\n\nThis link is unique to you, works once, and expires one hour after it is sent. If you did not ask for a password reset, you can ignore this email.\n`;

  return { html, text };
}

/**
 * Prints the action link to the server log when no email provider is
 * configured, so a developer can still complete the flow locally.
 *
 * In production the link is never printed: a log line is a place a live reset
 * token must not end up.
 */
export function logEmailFallback(kind: string, to: string, url: string): void {
  if (emailProviderConfigured()) return;
  if (process.env.NODE_ENV === "production") {
    console.info(`[wealthos] ${kind} link for ${to}: ${redactLink(url)}`);
    return;
  }
  console.info(`[wealthos] ${kind} link for ${to}: ${url}`);
}
