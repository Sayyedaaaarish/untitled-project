import { Suspense } from "react";
import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Sign in | WEALTHOS",
  description:
    "Sign in to your WEALTHOS account to reach your dashboard, studios and saved projects.",
  robots: { index: false, follow: true },
};

export default async function SignInPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <SignInForm />
    </Suspense>
  );
}
