import "server-only";

/**
 * The single place that decides whether this deployment can move real money.
 *
 * WEALTHOS ships in "simulated" mode: the Free plan is fully usable, Pro is priced
 * and visible but marked Coming Soon, and a clearly labelled TEST checkout exists
 * for development testing. Real payments stay impossible until a Razorpay merchant
 * is verified and live credentials are configured server-side.
 */

export type PaymentMode = "simulated" | "live";

/** Provider recorded on rows that represent real money movement. */
export const RAZORPAY_PROVIDER = "razorpay";

/** Provider recorded on rows that are development simulations. Never grants access. */
export const SIMULATED_PROVIDER = "simulated";

/** Status used for simulated rows, so they can never be mistaken for paid ones. */
export const SIMULATED_STATUS = "simulated";

function envFlag(name: string): boolean {
  const value = process.env[name];
  return value === "true" || value === "1" || value === "yes";
}

/** True when Razorpay credentials are present on the server. Secrets never reach the client. */
export function razorpayCredentialsPresent(): boolean {
  return Boolean(
    process.env.RAZORPAY_ACCESS_TOKEN ||
      (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  );
}

/** True only after the Razorpay merchant account has been verified by Razorpay. */
export function merchantVerified(): boolean {
  return envFlag("RAZORPAY_MERCHANT_VERIFIED");
}

/**
 * Real payments are only ever possible when all three conditions hold:
 * the deployment explicitly opts in, the merchant is verified, and live
 * credentials exist on the server.
 */
export function livePaymentsEnabled(): boolean {
  return (
    process.env.PAYMENTS_MODE === "live" && merchantVerified() && razorpayCredentialsPresent()
  );
}

/** The mode this deployment is running in. */
export function paymentMode(): PaymentMode {
  return livePaymentsEnabled() ? "live" : "simulated";
}

/**
 * The simulated checkout is a development tool. It is available while the app is
 * in simulated mode and can be switched off explicitly with SIMULATED_CHECKOUT=off.
 * It is never available once live payments are enabled.
 */
export function simulatedCheckoutEnabled(): boolean {
  if (paymentMode() === "live") return false;
  return !envFlag("SIMULATED_CHECKOUT_OFF");
}

/** Human readable summary of what this deployment can currently do. */
export function paymentModeSummary(): {
  mode: PaymentMode;
  livePaymentsEnabled: boolean;
  simulatedCheckoutEnabled: boolean;
  merchantVerified: boolean;
  credentialsPresent: boolean;
  missing: string[];
} {
  const missing: string[] = [];
  if (process.env.PAYMENTS_MODE !== "live") missing.push("PAYMENTS_MODE=live");
  if (!merchantVerified()) missing.push("RAZORPAY_MERCHANT_VERIFIED=true");
  if (!process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_ACCESS_TOKEN) {
    missing.push("RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET");
  }
  return {
    mode: paymentMode(),
    livePaymentsEnabled: livePaymentsEnabled(),
    simulatedCheckoutEnabled: simulatedCheckoutEnabled(),
    merchantVerified: merchantVerified(),
    credentialsPresent: razorpayCredentialsPresent(),
    missing,
  };
}
