import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, CircleAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Verify your email — WEALTHOS",
  description: "Confirm your email address to activate your WEALTHOS account.",
};

const INVALID_TOKEN_MESSAGE =
  "That verification link is invalid or has expired. Request a new one and try again.";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; token?: string }>;
}) {
  const params = await searchParams;
  const error = params.error;

  return (
    <Card className="surface">
      <CardHeader>
        <CardTitle className="text-xl">
          {error ? "Verification failed" : "Email verified"}
        </CardTitle>
        <CardDescription>
          {error
            ? "We could not confirm your email address."
            : "Your email address is confirmed and your account is ready."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
            error
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald/30 bg-emerald/10 text-emerald-200"
          }`}
        >
          {error ? (
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          )}
          {error ? INVALID_TOKEN_MESSAGE : "You are signed in and can get straight to work."}
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild className="rounded-lg">
            <Link href={error ? "/auth/sign-in" : "/dashboard"}>
              {error ? "Back to sign in" : "Go to dashboard"}
            </Link>
          </Button>
          {error ? (
            <Button asChild variant="outline" className="rounded-lg">
              <Link href="/auth/forgot-password">Request a new link</Link>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
