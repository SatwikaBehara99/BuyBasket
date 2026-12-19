import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import OrderActionsClient from "./OrderActionsClient";

export const dynamic = "force-dynamic";

export default async function OrderDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  if (!user) {
    redirect("/login?callbackUrl=/orders");
  }

  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: { variant: true },
      },
    },
  });

  if (!order || (order.userId !== user.id && user.role !== "admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl shadow-xl text-center border border-slate-200 dark:border-slate-800 max-w-md w-full">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Order not found
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            This order does not exist or belongs to another account.
          </p>
          <Link
            href="/orders"
            className="inline-block mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-sm"
          >
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const steps = ["PROCESSING", "SHIPPED", "DELIVERED"];
  const currentIdx = steps.indexOf(order.status);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Order Tracking & Details
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Order #{order.id}
            </p>
          </div>
          <Link
            href="/orders"
            className="text-blue-600 dark:text-blue-400 font-semibold text-sm hover:underline"
          >
            ← Back to My Orders
          </Link>
        </div>

        {/* Summary & Tracking */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 mb-6">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Placed on {new Date(order.createdAt).toLocaleString("en-IN")}
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">
                Payment: {order.paymentMethod || "N/A"} •{" "}
                <span className="font-semibold">
                  {order.paymentStatus || "PENDING"}
                </span>
                {order.paymentRef && ` (${order.paymentRef})`}
              </p>
            </div>

            <div className="text-right">
              <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                {order.status}
              </span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                ₹{order.amount}
              </p>
            </div>
          </div>

          {currentIdx >= 0 && (
            <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
              {steps.map((step, i) => (
                <div key={step} className="text-center">
                  <div
                    className={`h-2 rounded-full mb-2 ${
                      i <= currentIdx
                        ? "bg-blue-600"
                        : "bg-slate-200 dark:bg-slate-800"
                    }`}
                  />
                  <span
                    className={`text-xs font-semibold ${
                      i <= currentIdx
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-400"
                    }`}
                  >
                    {step}
                  </span>
                </div>
              ))}
            </div>
          )}

          {order.cancelReason && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm">
              Cancellation reason: {order.cancelReason}
            </div>
          )}

          {order.returnReason && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-sm">
              Return request ({order.requestType}): {order.returnReason}
            </div>
          )}
        </div>

        {/* Items */}
        <div className="space-y-4 mb-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Ordered Items
          </h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-950 rounded-xl flex items-center justify-center p-2 shrink-0">
                  <Image
                    src={item.variant?.image || "/product-placeholder.svg"}
                    alt={item.name}
                    width={72}
                    height={72}
                    className="object-contain max-h-16 w-auto"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.variantName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Qty: {item.quantity} × ₹{item.priceAtPurchase}
                  </p>
                </div>
              </div>
              <p className="font-bold text-lg text-slate-900 dark:text-white">
                ₹{item.priceAtPurchase * item.quantity}
              </p>
            </div>
          ))}
        </div>

        {/* Price & Address */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 text-sm space-y-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
              Delivery Address
            </h2>
            <p className="font-semibold">{order.deliveryName}</p>
            <p className="text-slate-600 dark:text-slate-300">
              {order.deliveryArea}, {order.deliveryLocality}
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              {order.deliveryCity}, {order.deliveryState} - {order.deliveryPincode}
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              Phone: {order.deliveryPhone}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 text-sm space-y-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
              Price Summary
            </h2>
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
              <span>Delivery</span>
              <span>
                {(order.deliveryFee ?? 0) === 0
                  ? "FREE"
                  : `₹${order.deliveryFee}`}
              </span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>Total</span>
              <span>₹{order.amount}</span>
            </div>
          </div>
        </div>

        <OrderActionsClient
          orderId={order.id}
          status={order.status}
          requestType={order.requestType}
        />
      </div>
    </div>
  );
}
