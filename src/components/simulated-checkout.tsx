"use client";

import { useState } from "react";
import { FlaskConical, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { postJson } from "@/lib/client-api";

type SimulatedProduct = {
  id: string;
  name: string;
  description: string;
  amountInr: number;
  features: string[];
};

type Receipt = {
  id: string;
  label: string;
  headline: string;
  message: string;
};

export function SimulatedCheckout({ products }: { products: SimulatedProduct[] }) {
  const [selected, setSelected] = useState(products[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const product = products.find((p) => p.id === selected);

  async function simulate() {
    if (!product) return;
    setError(null);
    setReceipt(null);
    setPending(true);
    const result = await postJson<{ receipt?: Receipt; granted?: boolean }>(
      "/api/payments/simulate",
      { productId: product.id, method: "simulated_card" },
    );
    setPending(false);
    if (result.error || !result.data?.receipt) {
      setError(result.error ?? "The simulated checkout could not be completed.");
      return;
    }
    setReceipt(result.data.receipt);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-3 text-sm text-amber-100">
        <FlaskConical className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden />
        <span className="font-semibold">Development only.</span> This is a simulated checkout.
        No payment provider is contacted, no money moves, and no card, UPI or bank details are
        asked for or stored. Every transaction it creates is marked{" "}
        <span className="font-semibold uppercase">TEST</span>.
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}

      {receipt ? (
        <Card className="surface ring-1 ring-amber-400/40">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">{receipt.headline}</CardTitle>
              <Badge className="bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/40">
                {receipt.label}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Reference <span className="font-mono text-xs">{receipt.id}</span>
            </p>
            <p>{receipt.message}</p>
            <p className="flex items-center gap-2 text-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
              The Free plan stays active. A simulated payment never upgrades a subscription.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Simulated order summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {products.map((p) => (
              <label
                key={p.id}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card/40 p-3 has-[:checked]:border-emerald/40 has-[:checked]:bg-emerald/5"
              >
                <input
                  type="radio"
                  name="simulated-product"
                  value={p.id}
                  checked={selected === p.id}
                  onChange={() => setSelected(p.id)}
                  className="mt-1 accent-emerald-400"
                />
                <span className="flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{p.name}</span>
                    <span className="text-sm font-semibold tabular-nums">
                      ₹{p.amountInr.toLocaleString("en-IN")}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{p.description}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="rounded-lg border border-border bg-card/40 p-3 text-sm">
            <p className="font-medium">Payment method</p>
            <p className="mt-1 text-xs text-muted-foreground">
              A built-in fake method. There is no field for a card number, UPI id or CVV, and
              nothing you type here is transmitted or saved anywhere.
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button
            className="w-full rounded-lg"
            variant="outline"
            onClick={simulate}
            disabled={pending || !product}
          >
            {pending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                Running simulated payment…
              </>
            ) : (
              `Run simulated ${product?.name ?? "payment"}`
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
