import { cookies } from "next/headers";

const GUEST_AI_LIMIT = 5;

export async function getGuestAiUsage(): Promise<number> {
  const jar = await cookies();
  const raw = jar.get("wos_guest_ai")?.value;
  const count = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(count) ? count : 0;
}

export async function setGuestAiUsage(count: number): Promise<void> {
  const jar = await cookies();
  jar.set("wos_guest_ai", String(count), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export { GUEST_AI_LIMIT };
