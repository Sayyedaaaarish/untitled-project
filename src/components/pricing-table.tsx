"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

type RazorpayResponse = {
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
};

type RazorpayOptions = {
  key: string;
  name: string;
  description: string;
  order_id?: string;
  subscription_id?: string;
  amount?: number;
  currency?: string;
  prefill?: { name?: string; email?: string };
  theme?: { color: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  blurb: string;
  features: string[];
  cta: string;
  recommended?: boolean;
  comingSoon?: boolean;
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
    cta: "Start free",
  },
  {
    id: "wealthos-pro-monthly",
    name: "Pro",
    price: "₹1,499",
    period: "per month",
    blurb: "For people building this as a real, ongoing business.",
    features: [
      "500 AI generations each month",
      "Up to 1,000 saved projects",
      "Every studio, every format",
      "Priority access to new templates",
    ],
    cta: "Upgrade to Pro",
    recommended: true,
    comingSoon: true,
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
    comingSoon: true,
  },
];

export function PricingTable({ livePaymentsEnabled }: { livePaymentsEnabled: boolean }) {
  const { data: session } = useSession();
  const [pending, setPending] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scriptPromise = useRef<Promise<void> | null>(null);

  const loadCheckoutScript = useCallback(() => {
    if (typeof window === "undefined") return Promise.reject(new Error("Checkout is unavailable."));
    if (window.Razorpay) return Promise.resolve();
    if (scriptPromise.current) return scriptPromise.current;
    scriptPromise.current = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${CHECKOUT_SCRIPT}"]`,
      );
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("Checkout could not be loaded.")));
        return;
      }
      const script = document.createElement("script");
      script.src = CHECKOUT_SCRIPT;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Checkout could not be loaded."));
      document.body.appendChild(script);
    });
    return scriptPromise.current;
  }, []);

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

    const purchaseId = created.data.purchase.id;
    const checkout = await postJson<{
      type: "order" | "subscription";
      orderId?: string;
      subscriptionId?: string;
      key?: string;
      amount?: number;
      currency?: string;
      name?: string;
      description?: string;
    }>("/api/payments/checkout", { purchaseId });

    if (checkout.error || !checkout.data) {
      setPending(null);
      setError(checkout.error ?? "Checkout could not be started.");
      return;
    }

    const data = checkout.data;
    if (!data.key) {
      setPending(null);
      setError("The payment provider key is missing on this deployment.");
      return;
    }

    try {
      await loadCheckoutScript();
    } catch {
      setPending(null);
      setError("The secure checkout could not be loaded. Check your connection and try again.");
      return;
    }

    const user = session.user as { name?: string; email?: string };
    const razorpay = new window.Razorpay!({
      key: data.key,
      name: data.name ?? "WEALTHOS",
      description: data.description ?? "WEALTHOS plan",
      ...(data.type === "subscription"
        ? { subscription_id: data.subscriptionId }
        : { order_id: data.orderId, amount: data.amount, currency: data.currency ?? "INR" }),
      prefill: { name: user.name ?? "", email: user.email ?? "" },
      theme: { color: "#80BFFF" },
      handler: async (response: RazorpayResponse) => {
        setConfirming(true);
        const confirmed = await postJson<{ status?: string; granted?: boolean }>(
          "/api/payments/confirm",
          {
            purchaseId,
            razorpayPaymentId: response.razorpay_payment_id ?? "",
            razorpayOrderId: response.razorpay_order_id,
            razorpaySubscriptionId: response.razorpay_subscription_id,
          },
        );
        setConfirming(false);
        setPending(null);
        if (confirmed.error) {
          setError(confirmed.error);
          return;
        }
        setNotice(
          confirmed.data?.granted
            ? "Payment received. Your plan is active now."
            : "Payment received and is being confirmed. Refresh in a moment to see your plan.",
        );
      },
      modal: {
        ondismiss: () => {
          setPending(null);
          setNotice("Checkout closed. Your plan has not changed yet.");
        },
      },
    });
    razorpay.open();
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
        <p className="rounded-lg border border-ice/30 bg-ice/10 px-3 py-2 text-sm text-ice-800">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const comingSoon = Boolean(plan.comingSoon) && !livePaymentsEnabled;
          return (
            <Card
              key={plan.id}
              className={`surface card-glow transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_28px_60px_-40px_rgba(0,0,0,0.95)] ${
                plan.recommended ? "ring-1 ring-ice/30" : ""
              }`}
            >
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  {comingSoon ? (
                    <Badge className="bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/40">
                      Coming Soon
                    </Badge>
                  ) : plan.recommended ? (
                    <Badge className="bg-ice/15 text-ice-800 ring-1 ring-ice/30">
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
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm text-muted-foreground"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-ice-700" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.id === "free" ? (
                  <Button asChild className="w-full rounded-lg" variant="outline">
                    <Link href={session?.user ? "/plan" : "/auth/sign-up"}>
                      {session?.user ? "Your current plan" : plan.cta}
                    </Link>
                  </Button>
                ) : comingSoon ? (
                  <Button className="w-full rounded-lg" variant="outline" disabled>
                    Coming soon
                  </Button>
                ) : (
                  <Button
                    className="w-full rounded-lg"
                    variant={plan.recommended ? "default" : "outline"}
                    onClick={() => choose(plan.id)}
                    disabled={pending === plan.id}
                  >
                    {pending === plan.id ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                        {confirming ? "Confirming payment…" : "Preparing checkout…"}
                      </>
                    ) : (
                      plan.cta
                    )}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-ice-700" aria-hidden />
        {livePaymentsEnabled
          ? "Payments are processed in India in INR. Cancel any time before the next renewal."
          : "Everyone starts on Free. Paid plans open up once Razorpay goes live."}
      </p>
    </div>
  );
}
