"use client";

import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  blurb: string;
  features: string[];
  cta: string;
  recommended?: boolean;
};

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    period: "forever",
    blurb: "Enough to test whether WEALTHOS fits your business.",
    features: [
      "10 AI generations each month",
      "Save up to 25 projects",
      "Dashboard, learning center and AI assistant",
      "Publish landing pages",
    ],
    cta: "Your current plan",
  },
  {
    id: "wealthos-pro-monthly",
    name: "Pro",
    price: "₹1,499",
    period: "per month",
    blurb: "For people building this as a real, ongoing business.",
    features: [
      "500 AI generations each month",
      "Unlimited saved projects",
      "Every studio, every format",
      "Priority access to new templates",
    ],
    cta: "Upgrade to Pro",
    recommended: true,
  },
  {
    id: "wealthos-template-pack",
    name: "Template Pack",
    price: "₹999",
    period: "one time",
    blurb: "Ready-made business documents you can use immediately.",
    features: [
      "Business plan template with worked examples",
      "Pricing and unit-economics calculator",
      "30-day launch checklist",
      "Editable in Docs and Notion",
    ],
    cta: "Buy template pack",
  },
];

export function PricingTable() {
  const { data: session } = useSession();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function choose(planId: string) {
    setError(null);
    setNotice(null);
    if (!session?.user) {
      setError("Sign in first so we know which account to upgrade.");
      return;
    }
    if (planId === "free") {
      setNotice("You are already on the Free plan.");
      return;
    }
    setPending(planId);

    const created = await postJson<{ purchase: { id: string } }>("/api/payments/purchases", {
      productId: planId,
    });
    if (created.error || !created.data?.purchase) {
      setPending(null);
      setError(created.error ?? "That plan could not be started.");
      return;
    }

    const checkout = await postJson<{
      type: "order" | "subscription";
      orderId?: string;
      subscriptionId?: string;
      key?: string;
    }>("/api/payments/checkout", { purchaseId: created.data.purchase.id });

    setPending(null);
    if (checkout.error) {
      setError(checkout.error);
      return;
    }
    setNotice("Checkout created. Complete the payment to activate the plan.");
  }

  return (
    <div className="space-y-6">
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-sm text-emerald-200">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => (
          <Card
            key={plan.id}
            className={plan.recommended ? "surface ring-1 ring-emerald/30" : "surface"}
          >
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">{plan.name}</CardTitle>
                {plan.recommended ? (
                  <Badge className="bg-emerald/15 text-emerald-200 ring-1 ring-emerald/30">
                    Recommended
                  </Badge>
                ) : null}
              </div>
              <p className="mt-2">
                <span className="text-3xl font-semibold tabular-nums">{plan.price}</span>
                <span className="ml-1.5 text-sm text-muted-foreground">{plan.period}</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{plan.blurb}</p>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full rounded-lg"
                variant={plan.recommended ? "default" : "outline"}
                onClick={() => choose(plan.id)}
                disabled={pending === plan.id}
              >
                {pending === plan.id ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                    Preparing checkout…
                  </>
                ) : plan.cta}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
        Payments are processed in India in INR. Cancel any time before the next renewal.
      </p>
    </div>
  );
}
