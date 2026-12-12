import { CircleAlert, FlaskConical, ShieldCheck } from "lucide-react";
import { livePaymentsEnabled, simulatedCheckoutEnabled } from "@/lib/payments";

/**
 * Tells the visitor plainly whether checkout is live on this deployment.
 */
export function PaymentsNotice() {
  if (livePaymentsEnabled()) {
    return (
      <p className="rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-sm text-emerald-200">
        <ShieldCheck className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden />
        Payments are live. Checkout opens a secure Razorpay window and your plan activates as
        soon as the payment is confirmed.
      </p>
    );
  }

  if (simulatedCheckoutEnabled()) {
    return (
      <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">
        <FlaskConical className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden />
        <span className="font-semibold">Demo mode.</span> Pro is priced and coming soon, but
        Razorpay is not connected yet, so no card can be charged. The Free plan is fully
        functional. Developers can run a simulated{" "}
        <span className="font-semibold uppercase">TEST</span> checkout that never touches a
        payment provider.
      </p>
    );
  }

  return (
    <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">
      <CircleAlert className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden />
      Payments are not enabled on this deployment yet. Connect Razorpay in the workspace to
      activate checkout — until then the Free plan works fully and no card is ever charged.
    </p>
  );
}
