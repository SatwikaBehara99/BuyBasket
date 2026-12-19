"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/context/ToastContext";

export default function DeleteButton({
  id,
  children,
}: {
  id: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  async function deleteProduct() {
    if (!confirm("Delete (or archive if previously ordered) this product?")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast(data.error || "Delete failed", "error");
        return;
      }

      showToast(
        data.archived
          ? "Product archived to preserve historical orders"
          : "Product deleted",
        data.archived ? "info" : "success"
      );
      router.refresh();
    } catch {
      showToast("Failed to delete product", "error");
    }
  }

  return (
    <button
      type="button"
      onClick={deleteProduct}
      className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 rounded-lg text-sm font-medium"
    >
      {children}
      Delete
    </button>
  );
}
