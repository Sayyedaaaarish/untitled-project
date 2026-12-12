import { Suspense } from "react";
import { SignInForm } from "./sign-in-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function SignInPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <SignInForm />
    </Suspense>
  );
}
