import type { Metadata } from "next";
import { SignUpForm } from "./sign-up-form";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Create your account | WEALTHOS",
  description:
    "Create a free WEALTHOS account to generate business ideas, build products, publish landing pages and track your real numbers.",
  robots: { index: false, follow: true },
};

export default async function SignUpPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return <SignUpForm />;
}
