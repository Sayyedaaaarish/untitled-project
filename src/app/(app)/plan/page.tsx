import type { Metadata } from "next";
import Link from "next/link";
import { PricingTable } from "@/components/pricing-table";
import { PaymentsNotice } from "@/components/payments-notice";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/session";
import { getPlan } from "@/lib/limits";
import { PlanBadge } from "@/components/plan-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import { purchases } from "@/lib/schema";
import { formatInr } from "@/lib/format";
import { getAdminUser } from "@/lib/admin";
import { livePaymentsEnabled, simulatedCheckoutEnabled, SIMULATED_PROVIDER } from "@/lib/payments";

export const metadata: Metadata = {
  title: "Your Plan | WEALTHOS",
  description: "Your current WEALTHOS plan, billing history and limits.",
};

export default async function PlanPage() {
  const user = await requireUserPage();

  const plan = await getPlan(user.id);
  const rows = await db
    .select()
    .from(purchases)
    .where(eq(purchases.userId, user.id))
    .orderBy(desc(purchases.createdAt));

  const activeSubscription = rows.find(
    (r) =>
      r.type === "subscription" &&
      r.provider !== SIMULATED_PROVIDER &&
      ["active", "authenticated"].includes(r.status),
  );
  const live = livePaymentsEnabled();
  const simulated = simulatedCheckoutEnabled();
  // The internal test checkout link is only shown to an administrator.
  const admin = await getAdminUser();
  const isAdmin = Boolean(admin);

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
              Free plan: 10 AI generations each month and up to 25 saved projects. Pro is
              priced and coming soon, and no payment is collected while paid plans are
              closed.
            </p>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-4 text-base font-medium">Change your plan</h2>
        <div className="mb-4">
          <PaymentsNotice />
        </div>
        <PricingTable livePaymentsEnabled={live} />
        {simulated && isAdmin ? (
          <div className="mt-4 rounded-lg border border-dashed border-amber-400/40 bg-amber-400/5 px-3 py-3 text-sm text-amber-100">
            <p className="font-medium">Development testing</p>
            <p className="mt-1 text-xs text-muted-foreground">
              A simulated checkout is available for internal testing only. It records a
              transaction clearly marked as a test, collects no payment details and never
              upgrades your plan.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3 rounded-lg">
              <Link href="/dev/checkout">Open simulated checkout</Link>
            </Button>
          </div>
        ) : null}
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
              {rows.map((row) => {
                const isTest = row.provider === SIMULATED_PROVIDER;
                return (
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
                        {isTest ? " · no money moved" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {isTest ? (
                        <Badge className="bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/40">
                          TEST
                        </Badge>
                      ) : (
                        <Badge variant="outline">{row.status}</Badge>
                      )}
                      <span className="tabular-nums text-sm">
                        {isTest ? `${formatInr(row.amount)} (simulated)` : formatInr(row.amount)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
