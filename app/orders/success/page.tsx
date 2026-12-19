"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";

interface OrderDetail {
  id: string;
  amount: number;
  subtotal?: number | null;
  discount?: number | null;
  deliveryFee?: number | null;
  couponCode?: string | null;
  status: string;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  paymentRef?: string | null;
  createdAt: string;
  deliveryName?: string | null;
  deliveryPhone?: string | null;
  deliveryPincode?: string | null;
  deliveryLocality?: string | null;
  deliveryArea?: string | null;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryLandmark?: string | null;
  items: { id: string; name: string; variantName: string; quantity: number }[];
}

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(orderId));

  useEffect(() => {
    if (!orderId) return;

    let active = true;
    fetch(`/api/orders/${orderId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Unable to load order");
        }
        if (active) setOrder(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const effectiveError = error || (!orderId ? "No order ID provided." : "");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-300 text-sm">
            Loading your order confirmation...
          </p>
        </div>
      </div>
    );
  }

  if (effectiveError || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full text-center border border-slate-200 dark:border-slate-800">
          <AlertCircle size={40} className="text-red-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Order Details Unavailable
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            {effectiveError || "Order not found."}
          </p>
          <Link
            href="/orders"
            className="inline-block mt-6 bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold"
          >
            Go to My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-10">
      <div className="bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-10 max-w-2xl w-full space-y-5">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={36} />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Order Confirmed
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Thank you for shopping with BuyBasket. Your order is now{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {order.status}
            </strong>
            .
          </p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">ORDER ID</p>
          <p className="font-bold text-sm text-blue-700 dark:text-blue-300 break-all">
            {order.id}
          </p>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 text-sm space-y-1">
          <p className="font-bold text-emerald-700 dark:text-emerald-300">
            Payment Status: {order.paymentStatus || "CONFIRMED"}
          </p>
          <p className="text-slate-700 dark:text-slate-300">
            Method: {order.paymentMethod || "N/A"}{" "}
            {order.paymentRef && `• Ref: ${order.paymentRef}`}
          </p>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 text-sm space-y-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>₹{order.subtotal ?? order.amount}</span>
          </div>
          {(order.discount ?? 0) > 0 && (
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
              <span>
                Discount {order.couponCode ? `(${order.couponCode})` : ""}
              </span>
              <span>−₹{order.discount}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Delivery Fee</span>
            <span>
              {(order.deliveryFee ?? 0) === 0 ? "FREE" : `₹${order.deliveryFee}`}
            </span>
          </div>
          <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-200 dark:border-slate-700">
            <span>Total Amount</span>
            <span className="text-blue-600 dark:text-blue-400">
              ₹{order.amount}
            </span>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 text-sm">
          <h2 className="font-bold mb-2 text-slate-900 dark:text-white">
            Delivery Address
          </h2>
          <p className="font-semibold">{order.deliveryName}</p>
          <p className="text-slate-600 dark:text-slate-300">
            {order.deliveryArea}, {order.deliveryLocality}, {order.deliveryCity},{" "}
            {order.deliveryState} - {order.deliveryPincode}
          </p>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Phone: {order.deliveryPhone}
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white">
            Items ({order.items.length})
          </h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex justify-between text-sm border-b border-slate-200 dark:border-slate-800 pb-2"
            >
              <span>
                {item.name} ({item.variantName})
              </span>
              <span className="font-semibold">× {item.quantity}</span>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2">
          <Link
            href={`/orders/${order.id}`}
            className="bg-blue-600 hover:bg-blue-700 text-white text-center py-3 rounded-xl font-semibold text-sm transition"
          >
            Track Order →
          </Link>
          <Link
            href="/products"
            className="border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-center py-3 rounded-xl font-semibold text-sm transition"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
      <OrderSuccessContent />
    </Suspense>
  );
}
