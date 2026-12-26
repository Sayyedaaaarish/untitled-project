import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { purchases } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";
import { getAdminUser } from "@/lib/admin";
import { getProduct } from "@/lib/products";
import {
  SIMULATED_PROVIDER,
  SIMULATED_STATUS,
  simulatedCheckoutEnabled,
} from "@/lib/payments";

const schema = z.object({
  productId: z.string().min(1),
  /**
   * A label for the fake payment method used in the simulation.
   * No card number, UPI id, CVV or any other payment credential is accepted here.
   */
  method: z.enum(["simulated_card", "simulated_upi"]).default("simulated_card"),
});

/**
 * Simulated checkout. Development testing only.
 *
 * It records a TEST transaction so the rest of the app (billing history, plan page,
 * receipts) can be exercised end to end, but:
 *  - no real payment details are collected or stored,
 *  - no money moves and no provider is contacted,
 *  - the row is tagged with the simulated provider so it can never grant Pro access.
 */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!simulatedCheckoutEnabled()) {
      return ok(
        {
          error:
            "The simulated checkout is not available on this deployment. It is a development tool only.",
        },
        { status: 503 },
      );
    }

    // Server-side authorisation. Hiding the button is not enough: the endpoint
    // itself is limited to an administrator on the account.
    const admin = await getAdminUser();
    if (!admin) {
      return ok({ error: "Not found" }, { status: 404 });
    }

    const input = await parseBody(request, schema);
    const product = getProduct(input.productId);
    if (!product || !product.active) {
      return ok({ error: "That plan is not available." }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(purchases)
      .where(eq(purchases.userId, user.id));
    const alreadySubscribed = existing.some(
      (p) =>
        p.productId === product.id &&
        p.provider === SIMULATED_PROVIDER &&
        ["simulated", "active", "authenticated"].includes(p.status),
    );
    if (alreadySubscribed) {
      return ok({ error: "You already have a simulated purchase for this plan." }, { status: 409 });
    }

    const testRef = `TEST_${crypto.randomUUID().replace(/-/g, "").slice(0, 20).toUpperCase()}`;
    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      buyerEmail: user.email,
      type:
        product.id === "wealthos-template-pack"
          ? ("one_time" as const)
          : ("subscription" as const),
      productId: product.id,
      productName: `${product.name} (TEST)`,
      amount: Math.round(product.amountInr * 100),
      currency: "INR",
      status: SIMULATED_STATUS,
      provider: SIMULATED_PROVIDER,
      providerRef: testRef,
      providerPaymentId: `${testRef}_PAY`,
      method: "test",
      paidAt: null,
      currentEnd: null,
      cancelAtPeriodEnd: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.insert(purchases).values(row);

    return ok(
      {
        purchase: row,
        receipt: {
          id: testRef,
          label: "TEST",
          headline: "TEST transaction, simulated",
          message:
            "No money moved. No payment details were collected. Your plan has not been upgraded.",
        },
        granted: false,
      },
      { status: 201 },
    );
  } catch (error) {
    return fail(error);
  }
}
