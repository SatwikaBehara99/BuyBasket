import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { CreditCard, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  const orders = await prisma.order.findMany({
    include: { user: { select: { email: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto text-slate-900 dark:text-white space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <CreditCard className="text-blue-600" /> Payment Records & Demo Risk
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Simulated payment logs alongside an explainable rule-based demo risk
          score.
        </p>
      </div>

      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
        <ShieldAlert size={18} className="shrink-0 mt-0.5" />
        <span>
          <strong>Demonstration Disclaimer:</strong> The fraud-risk score shown
          here uses simple explainable transaction rules (order amount, item
          count, 24h velocity, prior failures, account age) for demonstration
          purposes only — it is not a validated production fraud detection
          system.
        </span>
      </div>

      <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <table className="w-full text-left text-sm min-w-[780px]">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Order / Ref</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Method</th>
              <th className="p-4">Payment Status</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Demo Risk Indicator</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {orders.map((o) => {
              let reasons: string[] = [];
              if (o.riskReasons) {
                try {
                  const parsed = JSON.parse(o.riskReasons);
                  if (Array.isArray(parsed)) reasons = parsed;
                } catch {
                  reasons = [o.riskReasons];
                }
              }

              const riskStyle =
                o.riskLevel === "HIGH"
                  ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                  : o.riskLevel === "MEDIUM"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";

              return (
                <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-4">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      #{o.id.slice(-8)}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {o.paymentRef || "No ref"}
                    </p>
                  </td>
                  <td className="p-4 text-xs">
                    {o.user?.email || "Customer"}
                  </td>
                  <td className="p-4 font-medium">{o.paymentMethod || "COD"}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">
                      {o.paymentStatus || "PENDING"}
                    </span>
                  </td>
                  <td className="p-4 font-bold">₹{o.amount}</td>
                  <td className="p-4">
                    {o.riskLevel ? (
                      <div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${riskStyle}`}
                        >
                          {o.riskLevel} ({o.riskScore}/100)
                        </span>
                        {reasons.length > 0 && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                            {reasons.join(" • ")}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Legacy order</span>
                    )}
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
