import "server-only";

type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  /** The action link. Logged whenever the email cannot be delivered. */
  linkUrl?: string;
};

/**
 * True when a transactional email provider is configured.
 *
 * WEALTHOS ships with Resend. Without a key, emails are never sent and auth
 * features that depend on delivery (email verification) stay switched off, so
 * nobody gets locked out of an account they cannot verify.
 */
export function emailProviderConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/**
 * Sends a transactional email. Returns false when it could not be sent.
 * Never throws: a failed email must not break the auth flow that triggered it.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  linkUrl,
}: EmailMessage): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[wealthos] email not sent (no RESEND_API_KEY) — to: ${to}, subject: ${subject}`);
    if (linkUrl) console.info(`[wealthos] link for ${to}: ${linkUrl}`);
    return false;
  }

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "WEALTHOS <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      console.error("email send failed", res.status, await res.text());
      if (linkUrl) console.info(`[wealthos] link for ${to}: ${linkUrl}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("email send error", error);
    if (linkUrl) console.info(`[wealthos] link for ${to}: ${linkUrl}`);
    return false;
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
          If the button does not work, copy this link into your browser:<br />
          <a href="${url}" style="color:#10b981;word-break:break-all;">${url}</a>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = `${heading}\n\n${sentence}\n\n${action}: ${url}\n`;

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
