import { Suspense } from "react";
import Link from "next/link";
import { OrderStatus, Prisma } from "@prisma/client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import UpdateStatus from "./UpdateStatus";
import FilterOrders from "./FilterOrders";
import SearchOrders from "./SearchOrders";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const VALID_STATUSES = new Set<string>(Object.values(OrderStatus));

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string; page?: string }>;
}) {
  const { status, search, page } = await searchParams;
  const safeStatus =
    status && VALID_STATUSES.has(status) ? (status as OrderStatus) : undefined;
  const requestedPage = Number.parseInt(page || "1", 10);
  const safePage =
    Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const where: Prisma.OrderWhereInput = {
    ...(safeStatus && { status: safeStatus }),
    ...(search && {
      OR: [
        { id: { contains: search, mode: "insensitive" } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ],
    }),
  };

  const [groupedStats, totalOrders] = await Promise.all([
    prisma.order.groupBy({
      by: ["status"],
      _count: { status: true },
      _sum: { amount: true },
    }),
    prisma.order.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));
  const currentPage = Math.min(safePage, totalPages);

  const orders = await prisma.order.findMany({
    where,
    include: {
      items: true,
      user: { select: { email: true } },
    },
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const statByStatus = new Map(groupedStats.map((g) => [g.status, g]));
  const processingOrders = statByStatus.get("PROCESSING")?._count.status ?? 0;
  const shippedOrders = statByStatus.get("SHIPPED")?._count.status ?? 0;
  const deliveredOrders = statByStatus.get("DELIVERED")?._count.status ?? 0;
  const cancelledOrders = statByStatus.get("CANCELLED")?._count.status ?? 0;
  const totalRevenue = statByStatus.get("DELIVERED")?._sum.amount ?? 0;

  const buildPageHref = (targetPage: number) => {
    const sp = new URLSearchParams();
    if (safeStatus) sp.set("status", safeStatus);
    if (search) sp.set("search", search);
    if (targetPage > 1) sp.set("page", String(targetPage));
    const q = sp.toString();
    return q ? `/admin/orders?${q}` : "/admin/orders";
  };

  return (
    <div className="p-6 md:p-10 text-slate-900 dark:text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Manage Orders</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
          {totalOrders.toLocaleString("en-IN")} matching orders • Page{" "}
          {currentPage} of {totalPages}
        </p>
      </div>

      <Suspense fallback={null}>
        <SearchOrders />
      </Suspense>

      <Suspense fallback={null}>
        <FilterOrders />
      </Suspense>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-amber-100 dark:bg-amber-950/60 dark:text-amber-100 p-4 rounded-2xl">
          <h2 className="text-sm font-semibold">Processing</h2>
          <p className="text-2xl font-bold mt-1 tabular-nums">
            {processingOrders}
          </p>
        </div>
        <div className="bg-blue-100 dark:bg-blue-950/60 dark:text-blue-100 p-4 rounded-2xl">
          <h2 className="text-sm font-semibold">Shipped</h2>
          <p className="text-2xl font-bold mt-1 tabular-nums">{shippedOrders}</p>
        </div>
        <div className="bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-100 p-4 rounded-2xl">
          <h2 className="text-sm font-semibold">Delivered</h2>
          <p className="text-2xl font-bold mt-1 tabular-nums">
            {deliveredOrders}
          </p>
        </div>
        <div className="bg-red-100 dark:bg-red-950/60 dark:text-red-100 p-4 rounded-2xl">
          <h2 className="text-sm font-semibold">Cancelled</h2>
          <p className="text-2xl font-bold mt-1 tabular-nums">
            {cancelledOrders}
          </p>
        </div>
        <div className="bg-purple-100 dark:bg-purple-950/60 dark:text-purple-100 p-4 rounded-2xl col-span-2 md:col-span-1">
          <h2 className="text-sm font-semibold">Delivered Revenue</h2>
          <p className="text-2xl font-bold mt-1 tabular-nums">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-slate-500 dark:text-slate-400">
          No orders found matching the current filters.
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const riskBadge =
              order.riskLevel === "HIGH"
                ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                : order.riskLevel === "MEDIUM"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";

            return (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs p-6"
              >
                <div className="flex flex-wrap justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Order ID
                    </p>
                    <p className="font-semibold text-sm break-all">
                      {order.id}
                    </p>
                    <p className="text-xs text-slate-500 mt-2 dark:text-slate-400">
                      Customer: {order.user?.email || "Guest"} •{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                        {order.paymentMethod || "COD"} (
                        {order.paymentStatus || "PENDING"})
                      </span>
                      {order.riskLevel && (
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${riskBadge}`}
                        >
                          Demo Risk: {order.riskLevel} ({order.riskScore})
                        </span>
                      )}
                      {order.requestType === "RETURN_REQUESTED" && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                          Return Requested
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <UpdateStatus id={order.id} currentStatus={order.status} />
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-center text-xs font-semibold"
                    >
                      View Details
                    </Link>
                  </div>
                </div>

                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex justify-between bg-slate-50 dark:bg-slate-800/60 text-sm"
                    >
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.variantName} • Qty: {item.quantity}
                        </p>
                      </div>
                      <div className="font-bold tabular-nums">
                        ₹
                        {(item.priceAtPurchase * item.quantity).toLocaleString(
                          "en-IN"
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-right mt-4 font-bold text-lg tabular-nums">
                  Total: ₹{order.amount.toLocaleString("en-IN")}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Admin orders pagination"
          className="mt-8 flex flex-wrap items-center justify-center gap-2"
        >
          {currentPage > 1 ? (
            <Link
              href={buildPageHref(currentPage - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft size={16} />
              Prev
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2 text-sm text-slate-400">
              <ChevronLeft size={16} />
              Prev
            </span>
          )}

          {Array.from({ length: totalPages }, (_, idx) => idx + 1)
            .filter(
              (p) =>
                p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1
            )
            .map((p, index, visible) => {
              const prev = visible[index - 1];
              return (
                <span key={p} className="inline-flex items-center gap-2">
                  {prev && p - prev > 1 && (
                    <span className="px-1 text-slate-400">…</span>
                  )}
                  <Link
                    href={buildPageHref(p)}
                    aria-current={p === currentPage ? "page" : undefined}
                    className={`min-w-9 h-9 px-3 rounded-xl text-sm font-semibold flex items-center justify-center ${
                      p === currentPage
                        ? "bg-blue-600 text-white"
                        : "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </Link>
                </span>
              );
            })}

          {currentPage < totalPages ? (
            <Link
              href={buildPageHref(currentPage + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight size={16} />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2 text-sm text-slate-400">
              Next
              <ChevronRight size={16} />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
