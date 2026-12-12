import { CircleAlert } from "lucide-react";
import { razorpayConfigured } from "@/lib/products";

/**
 * Tells the visitor plainly whether checkout is live on this deployment.
 */
export function PaymentsNotice() {
  if (razorpayConfigured()) {
    return (
      <p className="rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-sm text-emerald-200">
        Payments are live. Checkout opens a secure Razorpay window and your plan activates as
        soon as the payment is confirmed.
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
