import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/admin";
import { assertSameOrigin } from "@/lib/api";
import {
  authEmail,
  emailFromAddress,
  emailProviderLabel,
  sendEmail,
  senderDomainStatus,
} from "@/lib/email";

export const runtime = "nodejs";

const bodySchema = z.object({
  to: z.email("Enter a valid email address.").optional(),
});

/**
 * Admin-only: sends a real test email through the configured provider so the
 * delivery setup can be verified on a live deployment.
 */
export async function POST(request: Request) {
  const admin = await getAdminUser();
  if (!admin) return NextResponse.json({ message: "Not found" }, { status: 404 });

  assertSameOrigin(request);

  let to = admin.email ?? "";
  try {
    const body = bodySchema.parse(await request.json());
    if (body.to) to = body.to.trim();
  } catch {
    // fall back to the admin's own address
  }

  const url = `${process.env.BETTER_AUTH_URL ?? ""}/auth/sign-in`;
  const { html, text } = authEmail({
    heading: "WEALTHOS email delivery works",
    sentence:
      "This is a test message from your WEALTHOS deployment. Password reset links will be delivered the same way.",
    url,
    action: "Sign in",
  });

  const result = await sendEmail({
    to,
    subject: "WEALTHOS test email",
    html,
    text,
  });

  const domain = await senderDomainStatus();

  return NextResponse.json(
    {
      ok: result.ok,
      provider: emailProviderLabel(),
      from: emailFromAddress(),
      to,
      error: result.error,
      hint: result.hint,
      domain,
    },
    { status: result.ok ? 200 : 502 },
  );
}
