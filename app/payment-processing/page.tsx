"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

function PaymentProcessingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, appliedCoupon, clearCart } = useCart();
  const { showToast } = useToast();

  const addressId = searchParams.get("addressId");
  const method = searchParams.get("method") || "COD";
  const outcome = searchParams.get("outcome") || "SUCCESS";

  const hasOrdered = useRef(false);
  const [failedOrderId, setFailedOrderId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!addressId || cart.length === 0) return;

    async function placeOrder() {
      if (hasOrdered.current) return;
      hasOrdered.current = true;

      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            addressId,
            paymentMethod: method,
            simulateOutcome: outcome,
            couponCode: appliedCoupon?.code || null,
            items: cart.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
            })),
          }),
        });

        const data = await res.json();

        if (res.status === 402 && data?.order?.id) {
          setFailedOrderId(data.order.id);
          setErrorMsg(
            data.error || "Simulated online payment was declined."
          );
          return;
        }

        if (!res.ok || !data?.order?.id) {
          setErrorMsg(data?.error || "Order could not be placed.");
          return;
        }

        clearCart();
        router.replace(`/orders/success?orderId=${data.order.id}`);
      } catch {
        setErrorMsg("Network error while confirming order.");
      }
    }

    placeOrder();
  }, [addressId, method, outcome, cart, appliedCoupon, clearCart, router]);

  const handleRetryPayment = async () => {
    if (!failedOrderId) return;
    setRetrying(true);
    try {
      const res = await fetch(`/api/orders/${failedOrderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RETRY_PAYMENT" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Retry failed", "error");
        return;
      }
      clearCart();
      showToast("Simulated payment succeeded!", "success");
      router.replace(`/orders/success?orderId=${failedOrderId}`);
    } catch {
      showToast("Retry failed", "error");
    } finally {
      setRetrying(false);
    }
  };

  if (failedOrderId || errorMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-8 max-w-md w-full text-center border border-slate-200 dark:border-slate-800">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mx-auto mb-5">
            <AlertTriangle size={32} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {failedOrderId ? "Simulated Payment Failed" : "Order Error"}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            {errorMsg}
          </p>

          <div className="mt-6 space-y-3">
            {failedOrderId && (
              <button
                type="button"
                disabled={retrying}
                onClick={handleRetryPayment}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
              >
                <RefreshCw size={16} />
                {retrying ? "Retrying..." : "Retry Simulated Payment (Success)"}
              </button>
            )}

            <Link
              href={failedOrderId ? `/orders/${failedOrderId}` : "/cart"}
              className="block w-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 py-3 rounded-xl font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {failedOrderId ? "View Order Status" : "Back to Cart"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-10 text-center border border-slate-200 dark:border-slate-800 max-w-md w-full">
        <div className="w-14 h-14 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-6" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Processing Your Demo Order...
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
          Verifying stock, pricing, and payment simulation status.
        </p>
      </div>
    </div>
  );
}

export default function PaymentProcessingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
      <PaymentProcessingContent />
    </Suspense>
  );
}
