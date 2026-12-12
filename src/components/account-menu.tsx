"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Settings, User, CreditCard, ChevronDown, AlertCircle, FileText, MessageSquare } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { authClient, useSession } from "@/lib/auth-client";

export function AccountMenu() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isPending) {
    return <div className="h-9 w-24 animate-pulse rounded-md bg-white/5" aria-hidden />;
  }

  if (!session?.user) {
    return (
      <Button asChild size="sm" className="rounded-lg">
        <Link href="/auth/sign-in">Sign in</Link>
      </Button>
    );
  }

  const name = session.user.name ?? session.user.email ?? "Account";
  const initial = name.slice(0, 1).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-white/5"
          aria-label="Account menu"
        >
          <Avatar className="h-7 w-7">
            {session.user.image ? (
              <AvatarImage src={session.user.image} alt="" />
            ) : null}
            <AvatarFallback className="bg-emerald/20 text-emerald-200 text-xs">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-28 truncate text-muted-foreground sm:block">
            {name}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="truncate text-xs text-muted-foreground">
          {session.user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/account">
            <User className="h-4 w-4" aria-hidden /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/security">
            <Settings className="h-4 w-4" aria-hidden /> Security
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/plan">
            <CreditCard className="h-4 w-4" aria-hidden /> Plan
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/feedback">
            <MessageSquare className="h-4 w-4" aria-hidden /> Feedback & bugs
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/privacy">
            <FileText className="h-4 w-4" aria-hidden /> Privacy policy
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/terms">
            <FileText className="h-4 w-4" aria-hidden /> Terms of service
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={signingOut}
          onSelect={async () => {
            setSigningOut(true);
            setError(null);
            const { error: signOutError } = await authClient.signOut();
            setSigningOut(false);
            if (signOutError) {
              setError(signOutError.message ?? "We could not sign you out. Try again.");
              return;
            }
            router.push("/auth/sign-in");
            router.refresh();
          }}
        >
          <LogOut className="h-4 w-4" aria-hidden /> {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
        {error ? (
          <p role="alert" className="flex items-start gap-2 px-2 py-1.5 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            {error}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
