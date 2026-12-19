"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, TicketPercent, Trash2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface CouponItem {
  id: string;
  code: string;
  description?: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number | null;
  active: boolean;
  usageCount: number;
}

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState("PERCENT");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("299");
  const [maxDiscount, setMaxDiscount] = useState("200");

  const loadCoupons = useCallback(async () => {
    const res = await fetch("/api/admin/coupons");
    const data = await res.json();
    setCoupons(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/coupons")
      .then((res) => res.json())
      .then((data) => {
        if (active) setCoupons(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        description,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to create coupon", "error");
      return;
    }
    setCode("");
    setDescription("");
    showToast("Coupon created", "success");
    loadCoupons();
  };

  const toggleActive = async (c: CouponItem) => {
    const res = await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !c.active }),
    });
    if (res.ok) {
      showToast("Coupon updated", "success");
      loadCoupons();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this coupon?")) return;
    const res = await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Coupon deleted", "info");
      loadCoupons();
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto text-slate-900 dark:text-white space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <TicketPercent className="text-blue-600" /> Coupon Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Create and manage promotional discount codes for customers.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Code (e.g. FESTIVE20)"
          required
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value)}
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        >
          <option value="PERCENT">Percentage (%)</option>
          <option value="FLAT">Flat Amount (₹)</option>
        </select>
        <input
          type="number"
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
          placeholder="Discount Value"
          required
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <input
          type="number"
          value={minOrderAmount}
          onChange={(e) => setMinOrderAmount(e.target.value)}
          placeholder="Min Order (₹)"
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <input
          type="number"
          value={maxDiscount}
          onChange={(e) => setMaxDiscount(e.target.value)}
          placeholder="Max Discount Cap (₹)"
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-sm"
        />

        <button
          type="submit"
          className="sm:col-span-2 lg:col-span-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
        >
          <Plus size={16} /> Create Coupon
        </button>
      </form>

      <div className="space-y-3">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="font-extrabold text-base text-blue-600 dark:text-blue-400">
                  {c.code}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                  {c.discountType === "PERCENT"
                    ? `${c.discountValue}% OFF`
                    : `₹${c.discountValue} OFF`}
                </span>
                <span className="text-xs text-slate-500">
                  Used {c.usageCount}×
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {c.description || "Promotional offer"} • Min order: ₹
                {c.minOrderAmount}
                {c.maxDiscount ? ` • Max cap: ₹${c.maxDiscount}` : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleActive(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                  c.active
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {c.active ? "Active" : "Paused"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c.id)}
                aria-label={`Delete ${c.code}`}
                className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
