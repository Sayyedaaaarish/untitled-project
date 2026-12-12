import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { purchases } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";
import { getProduct, razorpayRequest } from "@/lib/products";
import { livePaymentsEnabled, RAZORPAY_PROVIDER } from "@/lib/payments";

const schema = z.object({
  purchaseId: z.string().min(1),
});

type RazorpayPlan = { id: string };

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!livePaymentsEnabled()) {
      return ok(
        {
          error:
            "Real checkout is not enabled on this deployment. Razorpay needs a verified merchant and live server credentials before any payment can be processed. Pro is coming soon.",
        },
        { status: 503 },
      );
    }
    const input = await parseBody(request, schema);

    const [purchase] = await db
      .select()
      .from(purchases)
      .where(eq(purchases.id, input.purchaseId));
    if (!purchase || purchase.userId !== user.id) {
      return ok({ error: "That purchase was not found." }, { status: 404 });
    }
    if (purchase.status === "paid") {
      return ok({ error: "This purchase is already complete." }, { status: 409 });
    }
    if (purchase.provider !== RAZORPAY_PROVIDER) {
      return ok(
        { error: "Simulated purchases cannot be sent to the payment provider." },
        { status: 400 },
      );
    }

    const product = getProduct(purchase.productId);
    if (!product) {
      return ok({ error: "That plan is not available." }, { status: 400 });
    }

    if (purchase.type === "one_time") {
      const order = await razorpayRequest<{ id: string }>("/orders", {
        method: "POST",
        body: {
          amount: purchase.amount,
          currency: purchase.currency,
          receipt: purchase.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 40),
          notes: { purchaseId: purchase.id, productId: product.id },
        },
      });
      await db
        .update(purchases)
        .set({ providerRef: order.id, updatedAt: new Date() })
        .where(and(eq(purchases.id, purchase.id), eq(purchases.userId, user.id)));
      return ok({
        type: "order",
        orderId: order.id,
        key: razorpayKeyIdPublic(),
        amount: purchase.amount,
        currency: purchase.currency,
        name: product.name,
        description: product.description,
      });
    }

    const planId = process.env.RAZORPAY_PLAN_ID_PRO;
    let subscriptionPlanId = planId;
    const isAnnual = product.id === "wealthos-pro-annual";
    if (!subscriptionPlanId) {
      const created = await razorpayRequest<RazorpayPlan>("/plans", {
        method: "POST",
        body: {
          period: isAnnual ? "yearly" : "monthly",
          interval: 1,
          item: { name: product.name, amount: purchase.amount, currency: purchase.currency },
          description: product.description,
        },
      });
      subscriptionPlanId = created.id;
    }
    const subscription = await razorpayRequest<{ id: string }>("/subscriptions", {
      method: "POST",
      body: {
        plan_id: subscriptionPlanId,
        total_count: isAnnual ? 1 : 12,
        customer_notify: true,
        notes: { purchaseId: purchase.id },
      },
    });
    await db
      .update(purchases)
      .set({ providerRef: subscription.id, updatedAt: new Date() })
      .where(and(eq(purchases.id, purchase.id), eq(purchases.userId, user.id)));
    return ok({
      type: "subscription",
      subscriptionId: subscription.id,
      key: razorpayKeyIdPublic(),
      amount: purchase.amount,
      currency: purchase.currency,
      name: product.name,
      description: product.description,
    });
  } catch (error) {
    return fail(error);
  }
}

function razorpayKeyIdPublic(): string | undefined {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID;
}
