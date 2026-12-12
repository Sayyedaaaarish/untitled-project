import { SignUpForm } from "./sign-up-form";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function SignUpPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return <SignUpForm />;
}
