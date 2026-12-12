import "server-only";
import { getSessionUser } from "./session";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
};

/**
 * Returns the signed-in admin, or null when there is none.
 *
 * The role lives on the user row, so it is set in the database and travels
 * with the session. It is never read from the request.
 */
export async function getAdminUser(): Promise<AdminUser | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return null;
  return { id: user.id, name: user.name, email: user.email };
}

export function isAdmin(role: string | undefined | null): boolean {
  return role === "admin";
}
