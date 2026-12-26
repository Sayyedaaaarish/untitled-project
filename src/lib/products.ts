import "server-only";
import { livePaymentsEnabled } from "./payments";

export type Product = {
  id: string;
  name: string;
  description: string;
  amountInr: number;
  features: string[];
  active: boolean;
  repeatable: boolean;
};

/** The product catalogue. The server decides the amount; the client only sends the id. */
export const PRODUCTS: Product[] = [
  {
    id: "wealthos-pro-monthly",
    name: "WEALTHOS Pro",
    description: "Full access to every AI studio, with far higher monthly limits.",
    amountInr: 1499,
    features: [
      "500 AI generations per month across all studios",
      "Up to 1,000 saved projects",
      "Published landing pages and full-length plans",
      "Priority access to new business templates",
    ],
    active: true,
    repeatable: false,
  },
  {
    id: "wealthos-pro-annual",
    name: "WEALTHOS Pro Annual",
    description: "The same Pro access, paid once for twelve months.",
    amountInr: 14999,
    features: [
      "Everything in Pro, for twelve months",
      "500 AI generations per month",
      "Up to 1,000 saved projects",
      "Two months free compared to monthly billing",
    ],
    active: true,
    repeatable: false,
  },
  {
    id: "wealthos-template-pack",
    name: "Premium Business Template Pack",
    description: "Ready-made business plan, pricing and launch templates.",
    amountInr: 999,
    features: [
      "Business plan template with worked examples",
      "Pricing and unit-economics calculator template",
      "30-day launch checklist",
      "Editable in Google Docs, Docs and Notion",
    ],
    active: true,
    repeatable: true,
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

/**
 * True only when this deployment can actually process a real payment.
 * Requires an explicit live opt-in, a verified Razorpay merchant and server-side
 * credentials. Otherwise the app runs entirely in simulated mode.
 */
export function razorpayConfigured(): boolean {
  return livePaymentsEnabled();
}

export function razorpayKeyId(): string | undefined {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID;
}

type RazorpayAuth = { Authorization: string };

function authHeader(): RazorpayAuth {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    const basic = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
    ).toString("base64");
    return { Authorization: `Basic ${basic}` };
  }
  return { Authorization: `Bearer ${process.env.RAZORPAY_ACCESS_TOKEN}` };
}

export async function razorpayRequest<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  if (!razorpayConfigured()) {
    throw new Error("Payments are not connected on this deployment yet.");
  }
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: init?.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(),
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error("razorpay error", res.status, detail);
    throw new Error("The payment provider could not complete that request. Try again shortly.");
  }
  return (await res.json()) as T;
}
