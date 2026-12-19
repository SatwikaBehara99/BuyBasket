import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const customers = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      _count: {
        select: { orders: true, addresses: true, reviews: true },
      },
      orders: {
        where: { status: { notIn: ["CANCELLED", "FAILED"] } },
        select: { amount: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto text-slate-900 dark:text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <Users className="text-blue-600" /> Customer Directory ({customers.length})
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Registered customer accounts, order activity, and spend summary.
        </p>
      </div>

      <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <table className="w-full text-left text-sm min-w-[640px]">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Addresses</th>
              <th className="p-4">Reviews</th>
              <th className="p-4">Total Spend</th>
              <th className="p-4">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {customers.map((c) => {
              const spend = c.orders.reduce((s, o) => s + o.amount, 0);
              return (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-4">
                    <p className="font-semibold">{c.name || "Unnamed"}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.email}
                    </p>
                  </td>
                  <td className="p-4">{c.phone}</td>
                  <td className="p-4 font-semibold">{c._count.orders}</td>
                  <td className="p-4">{c._count.addresses}</td>
                  <td className="p-4">{c._count.reviews}</td>
                  <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400">
                    ₹{spend}
                  </td>
                  <td className="p-4 text-xs text-slate-500">
                    {new Date(c.createdAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
