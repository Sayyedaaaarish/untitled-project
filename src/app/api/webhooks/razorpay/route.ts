import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { purchases } from "@/lib/schema";
import { livePaymentsEnabled, RAZORPAY_PROVIDER } from "@/lib/payments";

type WebhookEvent = {
  event: string;
  payload?: {
    purchase?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        status?: string;
        notes?: Record<string, string>;
        current_end?: number;
        cancel_at_cycle_end?: boolean;
      };
      notes?: Record<string, string>;
      id?: string;
      status?: string;
      current_end?: number;
      cancel_at_cycle_end?: boolean;
    };
  };
};

function verify(raw: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  // No real payment provider is connected until the merchant is verified and
  // live credentials are configured, so there is nothing legitimate to sign.
  if (!livePaymentsEnabled()) {
    return new Response("Payments are not enabled on this deployment.", { status: 503 });
  }

  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!verify(raw, signature)) {
    return new Response("Invalid signature", { status: 400 });
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw) as WebhookEvent;
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const entity = event.payload?.purchase?.entity;
  const providerRef = entity?.id ?? event.payload?.purchase?.id;
  if (!providerRef) return new Response("ok", { status: 200 });

  const [purchase] = await db
    .select()
    .from(purchases)
    .where(eq(purchases.providerRef, providerRef));
  if (!purchase) return new Response("ok", { status: 200 });
  if (purchase.provider !== RAZORPAY_PROVIDER) {
    return new Response("ok", { status: 200 });
  }

  if (event.event === "order.paid" && purchase.type === "one_time") {
    const amount = entity?.amount;
    // The captured amount has to match what was ordered. A mismatch means the
    // payment was for a different figure and must not mark the order paid.
    if (amount !== undefined && amount === purchase.amount) {
      await db
        .update(purchases)
        .set({ status: "paid", paidAt: new Date(), updatedAt: new Date() })
        .where(eq(purchases.id, purchase.id));
    }
  }

  if (event.event.startsWith("subscription.") && purchase.type === "subscription") {
    const status = entity?.status ?? event.payload?.purchase?.status;
    const currentEndSeconds = entity?.current_end ?? event.payload?.purchase?.current_end;
    const currentEnd = currentEndSeconds
      ? new Date(currentEndSeconds * 1000)
      : purchase.currentEnd;
    await db
      .update(purchases)
      .set({
        status: status ?? purchase.status,
        currentEnd,
        cancelAtPeriodEnd: Boolean(
          entity?.cancel_at_cycle_end ?? event.payload?.purchase?.cancel_at_cycle_end,
        ),
        updatedAt: new Date(),
      })
      .where(eq(purchases.id, purchase.id));
  }

  return new Response("ok", { status: 200 });
}
