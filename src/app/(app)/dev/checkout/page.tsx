import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SimulatedCheckout } from "@/components/simulated-checkout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PRODUCTS } from "@/lib/products";
import { paymentModeSummary, simulatedCheckoutEnabled } from "@/lib/payments";
import { requireSessionPage } from "@/lib/session";
import { getAdminUser } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Simulated Checkout (TEST) | WEALTHOS",
  description: "Development-only simulated checkout. No real payment is ever processed.",
};

export default async function SimulatedCheckoutPage() {
  await requireSessionPage("/dev/checkout");

  // The page exposes deployment and payment configuration, so it is limited
  // to administrators. Everyone else gets a plain not found.
  const admin = await getAdminUser();
  if (!admin) {
    notFound();
  }

  if (!simulatedCheckoutEnabled()) {
    notFound();
  }

  const products = PRODUCTS.filter((p) => p.active).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    amountInr: p.amountInr,
    features: p.features,
  }));

  const summary = paymentModeSummary();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Simulated checkout</h1>
        <p className="text-sm text-muted-foreground">
          A stand-in for the real Razorpay checkout, for development testing only. It records a
          clearly labelled TEST transaction so the rest of the app can be exercised end to end.
        </p>
      </div>

      <SimulatedCheckout products={products} />

      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Deployment payment status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Mode:{" "}
            <span className="font-medium text-foreground">
              {summary.mode === "live" ? "Live (real payments enabled)" : "Simulated (demo mode)"}
            </span>
          </p>
          <p>Merchant verified: {summary.merchantVerified ? "yes" : "no"}</p>
          <p>Server credentials present: {summary.credentialsPresent ? "yes" : "no"}</p>
          {summary.mode !== "live" && summary.missing.length ? (
            <p className="text-xs">
              To enable real checkout later, configure on the server:{" "}
              <span className="font-mono text-foreground">{summary.missing.join(", ")}</span>
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
