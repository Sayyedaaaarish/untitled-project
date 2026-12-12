import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/**
 * Guards a page that only makes sense for a signed-in user.
 * Signed-out visitors are sent to sign in and returned to the page after.
 */
export async function requireSessionPage(path: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(path)}`);
  }
  return user;
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  if (!session?.user) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
  };
}
