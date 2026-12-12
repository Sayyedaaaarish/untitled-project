import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { purchases } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";
import { razorpayRequest } from "@/lib/products";
import { livePaymentsEnabled, RAZORPAY_PROVIDER } from "@/lib/payments";

const schema = z.object({
  purchaseId: z.string().min(1),
  razorpayPaymentId: z.string().min(1).optional(),
  razorpayOrderId: z.string().min(1).optional(),
  razorpaySubscriptionId: z.string().min(1).optional(),
});

type RazorpayPayment = {
  id: string;
  order_id?: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
};

type RazorpaySubscription = {
  id: string;
  status: string;
  current_end?: number;
  cancel_at_cycle_end?: boolean;
};

/** Confirms a payment with the provider and grants access only when it is final. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!livePaymentsEnabled()) {
      return ok(
        { error: "Real checkout is not enabled on this deployment. Pro is coming soon." },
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
    if (purchase.status === "paid" || purchase.status === "active") {
      return ok({ status: purchase.status, alreadyConfirmed: true });
    }
    if (purchase.provider !== RAZORPAY_PROVIDER) {
      return ok(
        { error: "Simulated purchases are not real payments and cannot be confirmed." },
        { status: 400 },
      );
    }

    if (purchase.type === "subscription") {
      const subscriptionId = input.razorpaySubscriptionId ?? purchase.providerRef;
      if (!subscriptionId) {
        return ok({ error: "That subscription was not found." }, { status: 404 });
      }
      const subscription = await razorpayRequest<RazorpaySubscription>(
        `/subscriptions/${subscriptionId}`,
      );
      const granted = ["active", "authenticated", "pending"].includes(subscription.status);
      const currentEnd = subscription.current_end
        ? new Date(subscription.current_end * 1000)
        : null;
      await db
        .update(purchases)
        .set({
          status: subscription.status,
          providerRef: subscription.id,
          currentEnd,
          cancelAtPeriodEnd: Boolean(subscription.cancel_at_cycle_end),
          updatedAt: new Date(),
        })
        .where(and(eq(purchases.id, purchase.id), eq(purchases.userId, user.id)));
      return ok({ status: subscription.status, granted });
    }

    if (!input.razorpayPaymentId) {
      return ok({ error: "That payment could not be confirmed." }, { status: 400 });
    }

    const payment = await razorpayRequest<RazorpayPayment>(
      `/payments/${input.razorpayPaymentId}`,
    );
    const matches =
      (!input.razorpayOrderId || payment.order_id === input.razorpayOrderId) &&
      payment.amount === purchase.amount &&
      payment.currency === purchase.currency &&
      payment.status === "captured";

    if (!matches) {
      await db
        .update(purchases)
        .set({ status: "failed", updatedAt: new Date() })
        .where(and(eq(purchases.id, purchase.id), eq(purchases.userId, user.id)));
      return ok({ error: "That payment could not be confirmed.", granted: false }, { status: 402 });
    }

    await db
      .update(purchases)
      .set({
        status: "paid",
        providerPaymentId: payment.id,
        method: payment.method ?? null,
        paidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(purchases.id, purchase.id), eq(purchases.userId, user.id)));
    return ok({ status: "paid", granted: true });
  } catch (error) {
    return fail(error);
  }
}
