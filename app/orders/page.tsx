import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getAuthSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await getAuthSession();
  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!userId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 shadow-xl rounded-3xl p-10 text-center max-w-md w-full border border-slate-200 dark:border-slate-800">
          <div className="text-5xl mb-4">🔐</div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Please Login
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
            Sign in to view and track your orders.
          </p>
          <Link
            href="/login?callbackUrl=/orders"
            className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold text-sm"
          >
            Login
          </Link>
        </div>
      </div>
    );
  }

  const orders = await prisma.order.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  if (orders.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
        <div className="bg-white dark:bg-slate-900 shadow-xl rounded-3xl p-10 text-center max-w-md w-full border border-slate-200 dark:border-slate-800">
          <div className="text-5xl mb-4">📦</div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            No Orders Yet
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
            Start shopping and your orders will appear here.
          </p>
          <Link
            href="/products"
            className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold text-sm"
          >
            Shop Now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            My Orders
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Track shipments, manage cancellations, or request returns.
          </p>
        </div>

        <div className="space-y-4">
          {orders.map((order) => {
            const statusColor =
              order.status === "DELIVERED"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : order.status === "SHIPPED"
                ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                : order.status === "PROCESSING"
                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                : order.status === "PENDING"
                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-300"
                : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300";

            return (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm hover:shadow-lg transition border border-slate-200 dark:border-slate-800 hover:border-blue-500"
              >
                <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Order ID
                    </p>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white break-all">
                      {order.id}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.requestType === "RETURN_REQUESTED" && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                        Return Requested
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${statusColor}`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between items-center text-xs text-slate-500 dark:text-slate-400 gap-2 mb-4">
                  <span>
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <span>
                    {order.items.length} item{order.items.length > 1 ? "s" : ""}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {order.paymentMethod || "N/A"} ({order.paymentStatus || "PENDING"})
                  </span>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-xl font-bold text-slate-900 dark:text-white">
                    ₹{order.amount}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold text-sm">
                    View & Track →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
