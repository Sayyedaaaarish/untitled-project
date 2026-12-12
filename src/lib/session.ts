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

/**
 * The same guard for a page with no particular destination to return to.
 */
export async function requireUserPage(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth/sign-in");
  }
  return user;
}

/**
 * The path of the page being rendered.
 *
 * The proxy copies it onto the request as `x-pathname`, so a gated page can
 * send a signed-out visitor back to where they were after signing in.
 */
export async function currentPathname(): Promise<string> {
  const h = await headers();
  return h.get("x-pathname") ?? "/dashboard";
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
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
    role: (session.user as { role?: string }).role ?? "user",
  };
}
