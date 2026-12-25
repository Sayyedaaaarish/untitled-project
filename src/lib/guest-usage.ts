import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

const GUEST_AI_LIMIT = 5;
const COOKIE = "wos_guest_ai";

/**
 * The guest counter is signed so a visitor cannot simply clear or reset the
 * cookie to get more free generations. The signature uses the auth secret and
 * therefore never leaves the server.
 */
function secret(): string {
  return process.env.BETTER_AUTH_SECRET || process.env.NEXT_PUBLIC_APP_URL || "wealthos-local";
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function encode(count: number): string {
  return `${count}.${sign(String(count))}`;
}

function decode(raw: string | undefined): number {
  if (!raw) return 0;
  const [value, signature] = raw.split(".");
  if (!value || !signature) return 0;
  const expected = sign(value);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return 0;
  const count = Number.parseInt(value, 10);
  return Number.isFinite(count) && count >= 0 ? count : 0;
}

export async function getGuestAiUsage(): Promise<number> {
  const jar = await cookies();
  return decode(jar.get(COOKIE)?.value);
}

export async function setGuestAiUsage(count: number): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, encode(count), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export { GUEST_AI_LIMIT };
