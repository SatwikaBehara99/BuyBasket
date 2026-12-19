"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface ReviewMod {
  id: string;
  userName: string;
  rating: number;
  title?: string | null;
  comment: string;
  status: string;
  createdAt: string;
  product: { id: string; name: string };
  user: { email: string };
}

export default function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ReviewMod[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/reviews");
      const data = await res.json();
      setReviews(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const toggleStatus = async (r: ReviewMod) => {
    const nextStatus = r.status === "APPROVED" ? "HIDDEN" : "APPROVED";
    const res = await fetch(`/api/admin/reviews/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showToast(`Review marked ${nextStatus}`, "success");
      loadReviews();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this review permanently?")) return;
    const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Review deleted", "info");
      loadReviews();
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto text-slate-900 dark:text-white space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <MessageSquare className="text-blue-600" /> Review Moderation
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Approve, hide, or remove customer product reviews.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
          No customer reviews submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap justify-between gap-4"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded">
                    {r.rating} ★
                  </span>
                  <span className="font-bold text-sm">{r.product.name}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      r.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                {r.title && <p className="font-semibold text-sm">{r.title}</p>}
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {r.comment}
                </p>
                <p className="text-xs text-slate-400">
                  By {r.userName} ({r.user.email}) •{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </p>
              </div>

              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => toggleStatus(r)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {r.status === "APPROVED" ? "Hide" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  aria-label="Delete review"
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
