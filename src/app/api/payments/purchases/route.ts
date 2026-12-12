import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { purchases } from "@/lib/schema";
import { fail, ok, parseBody, requireUser } from "@/lib/api";
import { getProduct } from "@/lib/products";
import { livePaymentsEnabled, RAZORPAY_PROVIDER } from "@/lib/payments";

const schema = z.object({
  productId: z.string().min(1),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(purchases)
      .where(eq(purchases.userId, user.id));
    return ok({ purchases: rows });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!livePaymentsEnabled()) {
      return ok(
        {
          error:
            "Real checkout is not enabled on this deployment. Pro is coming soon — use the simulated TEST checkout for development testing.",
        },
        { status: 503 },
      );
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
        ["active", "authenticated", "pending"].includes(p.status),
    );
    if (alreadySubscribed) {
      return ok({ error: "You already have this plan." }, { status: 409 });
    }

    const row = {
      id: crypto.randomUUID(),
      userId: user.id,
      buyerEmail: user.email,
      type: product.id === "wealthos-template-pack" ? ("one_time" as const) : ("subscription" as const),
      productId: product.id,
      productName: product.name,
      amount: Math.round(product.amountInr * 100),
      currency: "INR",
      status: "created",
      provider: RAZORPAY_PROVIDER,
      providerRef: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await db.insert(purchases).values(row);
    return ok({ purchase: row }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
