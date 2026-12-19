import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { BarChart3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const [orders, variants] = await Promise.all([
    prisma.order.findMany({
      include: { items: true },
    }),
    prisma.productVariant.findMany({
      include: { product: { select: { name: true, category: true, status: true } } },
      orderBy: { stock: "asc" },
    }),
  ]);

  const statusBuckets: Record<string, { count: number; amount: number }> = {};
  const paymentBuckets: Record<string, { count: number; amount: number }> = {};
  const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};

  for (const o of orders) {
    statusBuckets[o.status] = statusBuckets[o.status] || { count: 0, amount: 0 };
    statusBuckets[o.status].count += 1;
    statusBuckets[o.status].amount += o.amount;

    const pm = o.paymentMethod || "UNKNOWN";
    paymentBuckets[pm] = paymentBuckets[pm] || { count: 0, amount: 0 };
    paymentBuckets[pm].count += 1;
    paymentBuckets[pm].amount += o.amount;

    if (
      o.status !== "CANCELLED" &&
      o.status !== "FAILED" &&
      o.status !== "RETURNED"
    ) {
      for (const item of o.items) {
        const entry = productSales[item.name] || {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        entry.qty += item.quantity;
        entry.revenue += item.priceAtPurchase * item.quantity;
        productSales[item.name] = entry;
      }
    }
  }

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const outOfStockCount = variants.filter(
    (v) => v.product.status === "ACTIVE" && v.stock === 0
  ).length;
  const lowStockCount = variants.filter(
    (v) => v.product.status === "ACTIVE" && v.stock > 0 && v.stock <= 5
  ).length;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto text-slate-900 dark:text-white space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2.5">
            <BarChart3 className="text-blue-600" /> Sales & Inventory Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Order status summary, payment channel breakdown, and top-performing
            products.
          </p>
        </div>
        <Link
          href="/admin"
          className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs sm:text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          ← Overview &amp; Charts
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-4">Orders by Status</h2>
          <div className="space-y-3 text-sm">
            {Object.entries(statusBuckets).map(([status, stats]) => (
              <div
                key={status}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60"
              >
                <span className="font-semibold">{status}</span>
                <span className="tabular-nums">
                  {stats.count} orders •{" "}
                  <strong>₹{stats.amount.toLocaleString("en-IN")}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-4">Payment Method Breakdown</h2>
          <div className="space-y-3 text-sm">
            {Object.entries(paymentBuckets).map(([pm, stats]) => (
              <div
                key={pm}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60"
              >
                <span className="font-semibold">{pm}</span>
                <span className="tabular-nums">
                  {stats.count} orders •{" "}
                  <strong>₹{stats.amount.toLocaleString("en-IN")}</strong>
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm">
            <span>Out-of-stock variants: <strong>{outOfStockCount}</strong></span>
            <span>Low-stock (1–5): <strong>{lowStockCount}</strong></span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <h2 className="font-bold text-lg mb-4">Top Selling Products</h2>
        {topProducts.length === 0 ? (
          <p className="text-sm text-slate-500">No completed sales yet.</p>
        ) : (
          <div className="space-y-2.5 text-sm">
            {topProducts.map((tp) => (
              <div
                key={tp.name}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60"
              >
                <span className="font-semibold">{tp.name}</span>
                <span className="tabular-nums">
                  {tp.qty} units sold •{" "}
                  <strong>₹{tp.revenue.toLocaleString("en-IN")}</strong>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
