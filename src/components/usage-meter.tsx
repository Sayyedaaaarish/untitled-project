"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { getJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

type Usage = {
  plan: "free" | "pro";
  limit: number;
  used: number;
};

export function UsageMeter() {
  const { data: session, isPending } = useSession();
  const [usage, setUsage] = useState<Usage | null>(null);

  useEffect(() => {
    if (isPending || !session?.user) return;
    getJson<Usage>("/api/usage").then(({ data }) => {
      if (data) setUsage(data);
    });
  }, [session, isPending]);

  if (!usage) return null;

  const pct = Math.min(100, Math.round((usage.used / usage.limit) * 100));
  const near = pct >= 80;

  return (
    <Card className="surface">
      <CardContent className="pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">
            {usage.plan === "pro" ? "Pro" : "Free"} plan usage
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {usage.used} of {usage.limit} AI runs this month
          </p>
        </div>
        <Progress value={pct} className="mt-3" aria-label="Monthly AI usage" />
        {near ? (
          <p className="mt-3 text-xs text-muted-foreground">
            You are close to your monthly limit.{" "}
            <Link href="/plan" className="text-emerald-200 underline underline-offset-4">
              Pro
            </Link>{" "}
            is coming soon and will raise this limit.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
