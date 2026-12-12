import { Suspense } from "react";
import { SignInForm } from "./sign-in-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function SignInPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <SignInForm />
    </Suspense>
  );
}
