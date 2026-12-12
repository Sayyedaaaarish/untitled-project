import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { currentPathname, requireSessionPage } from "@/lib/session";
import { getOnboardingProfile } from "@/lib/onboarding";

/**
 * Every page in this group is private, so the session is checked once here.
 * Signed-out visitors are sent to sign in and returned to the page they wanted.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = await currentPathname();
  const user = await requireSessionPage(pathname);
  // New accounts get one welcome flow before they reach the workspace.
  if (pathname !== "/onboarding" && !(await getOnboardingProfile(user.id))) {
    redirect("/onboarding");
  }
  return <AppShell>{children}</AppShell>;
}
