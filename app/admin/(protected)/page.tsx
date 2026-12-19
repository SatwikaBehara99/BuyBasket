import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getAdminAnalytics } from "@/lib/admin-analytics";
import AdminAnalyticsSection from "@/components/admin/components/AdminAnalyticsSection";
import {
  AlertTriangle,
  BarChart3,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [
    totalProducts,
    totalUsers,
    totalOrders,
    orders,
    lowStockVariants,
    returnRequests,
    initialAnalytics,
  ] = await Promise.all([
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.user.count(),
    prisma.order.count(),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { user: { select: { email: true } } },
    }),
    prisma.productVariant.findMany({
      where: {
        stock: { lte: 5 },
        product: { status: "ACTIVE" },
      },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { stock: "asc" },
      take: 8,
    }),
    prisma.order.count({ where: { requestType: "RETURN_REQUESTED" } }),
    getAdminAnalytics("30d", "daily"),
  ]);

  const paidRevenueAgg = await prisma.order.aggregate({
    where: {
      status: { notIn: ["CANCELLED", "FAILED", "RETURNED"] },
    },
    _sum: { amount: true },
  });
  const totalRevenue = paidRevenueAgg._sum.amount ?? 0;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto text-slate-900 dark:text-white space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Store performance, inventory alerts, and quick operations
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/admin/products/new"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
          >
            + Add Product
          </Link>
          <Link
            href="/admin/reports"
            className="border border-slate-300 dark:border-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <BarChart3 size={16} />
            Sales Reports
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-sm">
            <span>Net Order Revenue</span>
            <IndianRupee size={18} className="text-emerald-600" />
          </div>
          <p className="text-3xl font-bold mt-2 tabular-nums">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-sm">
            <span>Total Orders</span>
            <ShoppingBag size={18} className="text-blue-600" />
          </div>
          <p className="text-3xl font-bold mt-2 tabular-nums">
            {totalOrders.toLocaleString("en-IN")}
          </p>
          {returnRequests > 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
              {returnRequests} pending return request(s)
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-sm">
            <span>Active Products</span>
            <Package size={18} className="text-indigo-600" />
          </div>
          <p className="text-3xl font-bold mt-2 tabular-nums">
            {totalProducts.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-sm">
            <span>Registered Customers</span>
            <Users size={18} className="text-purple-600" />
          </div>
          <p className="text-3xl font-bold mt-2 tabular-nums">
            {totalUsers.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <AdminAnalyticsSection initialData={initialAnalytics} />

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Low Stock Alerts */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              Low-Stock Inventory Alerts (≤ 5)
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Manage Stock →
            </Link>
          </div>

          {lowStockVariants.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              All active product variants are sufficiently stocked.
            </p>
          ) : (
            <div className="space-y-2.5">
              {lowStockVariants.map((v) => (
                <Link
                  key={v.id}
                  href={`/admin/products/${v.product.id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-sm"
                >
                  <div>
                    <p className="font-semibold">{v.product.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {v.name}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      v.stock === 0
                        ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {v.stock === 0 ? "OUT OF STOCK" : `${v.stock} left`}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View All Orders →
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No orders placed yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-sm"
                >
                  <div>
                    <p className="font-semibold tabular-nums">
                      #{order.id.slice(-8)} • ₹{order.amount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {order.user?.email || "Customer"} • {order.paymentMethod || "COD"}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    {order.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
