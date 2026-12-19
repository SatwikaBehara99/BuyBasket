"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Banknote, CreditCard, ShieldAlert, CheckCircle2, XCircle } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { calculateOrderPricing } from "@/lib/pricing";

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addressId = searchParams.get("addressId");
  const { cart, appliedCoupon } = useCart();

  const [method, setMethod] = useState<"COD" | "DEMO_ONLINE">("DEMO_ONLINE");
  const [simulateOutcome, setSimulateOutcome] = useState<"SUCCESS" | "FAILURE">(
    "SUCCESS"
  );

  const pricing = calculateOrderPricing(cart, appliedCoupon);

  const handleContinue = () => {
    if (!addressId) {
      router.push("/checkout");
      return;
    }
    const outcome = method === "COD" ? "SUCCESS" : simulateOutcome;
    router.push(
      `/payment-processing?addressId=${encodeURIComponent(
        addressId
      )}&method=${method}&outcome=${outcome}`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl shadow-lg p-6 md:p-8 border border-slate-200 dark:border-slate-800">
        <div className="inline-flex items-center gap-2 bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
          <ShieldAlert size={14} />
          DEMO PAYMENT MODE — No real money or card details are collected
        </div>

        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
          Select Payment Method
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 mb-6">
          Total Payable:{" "}
          <strong className="text-slate-900 dark:text-white">
            ₹{pricing.total}
          </strong>
        </p>

        <div className="space-y-4">
          {/* Simulated Online Payment */}
          <div
            onClick={() => setMethod("DEMO_ONLINE")}
            className={`border-2 rounded-2xl p-5 cursor-pointer transition ${
              method === "DEMO_ONLINE"
                ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                : "border-slate-200 dark:border-slate-700 hover:border-blue-400"
            }`}
          >
            <div className="flex items-center gap-3">
              <CreditCard className="text-blue-600" size={22} />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Simulated Online Payment (Demo Gateway)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Test both payment success and payment failure scenarios safely.
                </p>
              </div>
            </div>

            {method === "DEMO_ONLINE" && (
              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSimulateOutcome("SUCCESS");
                  }}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition ${
                    simulateOutcome === "SUCCESS"
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <CheckCircle2 size={17} />
                  Simulate Success
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSimulateOutcome("FAILURE");
                  }}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition ${
                    simulateOutcome === "FAILURE"
                      ? "bg-red-600 border-red-600 text-white"
                      : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <XCircle size={17} />
                  Simulate Failure
                </button>
              </div>
            )}
          </div>

          {/* Cash on Delivery */}
          <div
            onClick={() => setMethod("COD")}
            className={`border-2 rounded-2xl p-5 cursor-pointer transition ${
              method === "COD"
                ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                : "border-slate-200 dark:border-slate-700 hover:border-blue-400"
            }`}
          >
            <div className="flex items-center gap-3">
              <Banknote className="text-emerald-600" size={22} />
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Cash on Delivery (COD)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pay when your order arrives at your doorstep.
                </p>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold mt-8 transition text-sm md:text-base"
        >
          {method === "COD"
            ? "Place Cash on Delivery Order →"
            : simulateOutcome === "FAILURE"
            ? "Run Simulated Payment Failure →"
            : "Complete Simulated Payment →"}
        </button>
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
      <PaymentContent />
    </Suspense>
  );
}
