import { AppShell } from "@/components/app-shell";
import { currentPathname, requireSessionPage } from "@/lib/session";

/**
 * Every page in this group is private, so the session is checked once here.
 * Signed-out visitors are sent to sign in and returned to the page they wanted.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSessionPage(await currentPathname());
  return <AppShell>{children}</AppShell>;
}
