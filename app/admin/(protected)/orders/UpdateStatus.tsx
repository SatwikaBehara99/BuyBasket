"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/context/ToastContext";

export default function UpdateStatus({
  id,
  currentStatus,
}: {
  id: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextStatus = e.target.value;
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });

    if (res.ok) {
      showToast(`Order status updated to ${nextStatus}`, "success");
      router.refresh();
    } else {
      showToast("Failed to update order status", "error");
    }
  };

  return (
    <select
      defaultValue={currentStatus}
      onChange={handleChange}
      className="border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
    >
      <option value="PENDING">PENDING</option>
      <option value="PROCESSING">PROCESSING</option>
      <option value="SHIPPED">SHIPPED</option>
      <option value="DELIVERED">DELIVERED</option>
      <option value="CANCELLED">CANCELLED</option>
      <option value="RETURNED">RETURNED</option>
      <option value="FAILED">FAILED</option>
    </select>
  );
}
