"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { useToast } from "@/context/ToastContext";

export default function OrderActionsClient({
  orderId,
  status,
  requestType,
}: {
  orderId: string;
  status: string;
  requestType?: string | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const canCancel = status === "PENDING" || status === "PROCESSING";
  const canReturn =
    status === "DELIVERED" && requestType !== "RETURN_REQUESTED";
  const canRetry = status === "FAILED";

  if (!canCancel && !canReturn && !canRetry) {
    return null;
  }

  const runAction = async (
    action: "CANCEL" | "RETURN" | "RETRY_PAYMENT"
  ) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Action failed", "error");
        return;
      }
      showToast(
        action === "CANCEL"
          ? "Order cancelled and stock restored"
          : action === "RETURN"
          ? "Return request submitted for admin review"
          : "Simulated payment completed!",
        "success"
      );
      setReason("");
      router.refresh();
    } catch {
      showToast("Failed to update order", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 mt-6 space-y-4">
      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
        Order Actions
      </h3>

      {canRetry && (
        <button
          type="button"
          disabled={loading}
          onClick={() => runAction("RETRY_PAYMENT")}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
        >
          <RefreshCw size={16} />
          {loading ? "Processing..." : "Retry Simulated Payment"}
        </button>
      )}

      {(canCancel || canReturn) && (
        <div className="space-y-3">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              canCancel
                ? "Reason for cancellation (optional)"
                : "Reason for return request (e.g. Damaged item, wrong size)"
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-white"
          />

          {canCancel && (
            <button
              type="button"
              disabled={loading}
              onClick={() => runAction("CANCEL")}
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              <XCircle size={16} />
              {loading ? "Cancelling..." : "Cancel Order"}
            </button>
          )}

          {canReturn && (
            <button
              type="button"
              disabled={loading}
              onClick={() => runAction("RETURN")}
              className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              <RotateCcw size={16} />
              {loading ? "Submitting..." : "Request Return (Demo)"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
