import "server-only";

/**
 * The single place that decides whether this deployment can move real money.
 *
 * WEALTHOS ships in "simulated" mode: the Free plan is fully usable, Pro is priced
 * and visible but marked Coming Soon, and a clearly labelled TEST checkout exists
 * for internal development testing. Real payments stay impossible until a Razorpay
 * merchant is verified and live credentials are configured server-side.
 *
 * On top of that there is an explicit approval switch, ALLOW_LIVE_PAYMENTS. It
 * has to be set to "true" before anything can charge a card, so a deployment
 * cannot start taking money by accident when the other variables happen to be
 * present.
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

/** The explicit approval switch. Nothing charges a card unless this is on. */
export function livePaymentsApproved(): boolean {
  return envFlag("ALLOW_LIVE_PAYMENTS");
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
 * Real payments are only ever possible when all four conditions hold:
 * the deployment explicitly approves live payments, the mode is set to live, the
 * merchant is verified, and live credentials exist on the server.
 */
export function livePaymentsEnabled(): boolean {
  return (
    livePaymentsApproved() &&
    process.env.PAYMENTS_MODE === "live" &&
    merchantVerified() &&
    razorpayCredentialsPresent()
  );
}

/** The mode this deployment is running in. */
export function paymentMode(): PaymentMode {
  return livePaymentsEnabled() ? "live" : "simulated";
}

/**
 * The simulated checkout is a development tool.
 *
 * It is never available in production, so a public deployment can not be
 * used to create fake purchase rows. It can also be switched off explicitly
 * with SIMULATED_CHECKOUT_OFF=true, and it is switched off automatically once
 * live payments are enabled.
 */
export function simulatedCheckoutEnabled(): boolean {
  if (paymentMode() === "live") return false;
  if (envFlag("SIMULATED_CHECKOUT_OFF")) return false;
  return process.env.NODE_ENV !== "production";
}

/** Human readable summary of what this deployment can currently do. */
export function paymentModeSummary(): {
  mode: PaymentMode;
  livePaymentsEnabled: boolean;
  simulatedCheckoutEnabled: boolean;
  livePaymentsApproved: boolean;
  merchantVerified: boolean;
  credentialsPresent: boolean;
  missing: string[];
} {
  const missing: string[] = [];
  if (!livePaymentsApproved()) missing.push("ALLOW_LIVE_PAYMENTS=true");
  if (process.env.PAYMENTS_MODE !== "live") missing.push("PAYMENTS_MODE=live");
  if (!merchantVerified()) missing.push("RAZORPAY_MERCHANT_VERIFIED=true");
  if (!process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_ACCESS_TOKEN) {
    missing.push("RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET");
  }
  return {
    mode: paymentMode(),
    livePaymentsEnabled: livePaymentsEnabled(),
    simulatedCheckoutEnabled: simulatedCheckoutEnabled(),
    livePaymentsApproved: livePaymentsApproved(),
    merchantVerified: merchantVerified(),
    credentialsPresent: razorpayCredentialsPresent(),
    missing,
  };
}
