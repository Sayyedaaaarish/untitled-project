import { CircleAlert, ShieldCheck } from "lucide-react";
import { livePaymentsEnabled } from "@/lib/payments";

/**
 * Tells the visitor plainly whether checkout is live on this deployment.
 *
 * The notice never mentions developer tooling or test checkout: those are
 * internal details and do not belong on a public pricing page.
 */
export function PaymentsNotice() {
  if (livePaymentsEnabled()) {
    return (
      <p className="rounded-lg border border-ice/30 bg-ice/10 px-3 py-2 text-sm text-ice-800">
        <ShieldCheck className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden />
        Payments are live. Checkout opens a secure payment window and your plan activates as
        soon as the payment is confirmed.
      </p>
    );
  }

  return (
    <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">
      <CircleAlert className="mr-2 inline h-4 w-4 align-text-bottom" aria-hidden />
      Paid plans are not available yet. The Free plan is fully functional, and no card can be
      charged. We will announce when Pro opens for purchase.
    </p>
  );
}
