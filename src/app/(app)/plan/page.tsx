import type { Metadata } from "next";
import { PricingTable } from "@/components/pricing-table";
import { PaymentsNotice } from "@/components/payments-notice";
import { getSessionUser } from "@/lib/session";
import { getPlan } from "@/lib/limits";
import { PlanBadge } from "@/components/plan-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import { purchases } from "@/lib/schema";
import { formatInr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Your Plan — WEALTHOS",
  description: "Your current WEALTHOS plan, billing history and limits.",
};

export default async function PlanPage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Sign in to see your plan</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Your plan, renewal date and billing history are tied to your account.
          </p>
        </CardContent>
      </Card>
    );
  }

  const plan = await getPlan(user.id);
  const rows = await db
    .select()
    .from(purchases)
    .where(eq(purchases.userId, user.id))
    .orderBy(desc(purchases.createdAt));

  const activeSubscription = rows.find(
    (r) =>
      r.type === "subscription" &&
      ["active", "authenticated", "pending"].includes(r.status),
  );

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Your plan</h1>
        <p className="text-sm text-muted-foreground">
          What you are paying for, when it renews, and every payment you have made.
        </p>
      </div>

      <Card className="surface">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-base">
              {plan === "pro" ? "WEALTHOS Pro" : "WEALTHOS Free"}
            </CardTitle>
            <PlanBadge isPro={plan === "pro"} />
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          {activeSubscription ? (
            <>
              <p>
                {formatInr(activeSubscription.amount)} {activeSubscription.currency} ·{" "}
                {activeSubscription.status === "paid" ? "one-time" : "subscription"}
              </p>
              {activeSubscription.currentEnd ? (
                <p>
                  {activeSubscription.cancelAtPeriodEnd
                    ? `Cancels on ${activeSubscription.currentEnd.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
                    : `Next charge on ${activeSubscription.currentEnd.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
                </p>
              ) : null}
            </>
          ) : (
            <p>
              Free plan: 10 AI generations each month and up to 25 saved projects. Upgrade
              for higher limits.
            </p>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-4 text-base font-medium">Change your plan</h2>
        <div className="mb-4">
          <PaymentsNotice />
        </div>
        <PricingTable />
      </div>

      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Billing history</CardTitle>
        </CardHeader>
        <CardContent>
          {!rows.length ? (
            <p className="text-sm text-muted-foreground">
              No payments yet. Everything you have done so far is on the free plan.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {rows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{row.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.createdAt.toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {row.method ? ` · ${row.method}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{row.status}</Badge>
                    <span className="tabular-nums text-sm">{formatInr(row.amount)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
