import Link from "next/link";
import { ArrowRight, ShieldCheck, Tag, Truck } from "lucide-react";

export default function Deals() {
  return (
    <section className="py-14 sm:py-16 bg-slate-900 dark:bg-slate-950 text-white border-y border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1.5 text-xs font-semibold text-blue-300">
              <Tag size={14} />
              Seasonal Offers & Coupons
            </span>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Save More on Everyday Upgrades
            </h2>

            <p className="text-slate-300 text-base leading-relaxed max-w-xl">
              Discover value pricing across Electronics, Fashion, Home &amp;
              Kitchen, and Pantry staples—plus instant coupon discounts at
              checkout.
            </p>

            <div className="pt-2">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3.5 text-sm sm:text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                Explore All Offers
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          {/* Right */}
          <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-800/60 p-5">
              <Truck size={26} className="text-blue-400" />
              <h3 className="mt-3 text-base font-semibold">Free Delivery</h3>
              <p className="mt-1.5 text-slate-300 text-sm leading-relaxed">
                Complimentary standard shipping on orders of ₹499 and above.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-800/60 p-5">
              <ShieldCheck size={26} className="text-emerald-400" />
              <h3 className="mt-3 text-base font-semibold">Protected Checkout</h3>
              <p className="mt-1.5 text-slate-300 text-sm leading-relaxed">
                Server-verified pricing, live stock checks, and demo COD or
                online flows.
              </p>
            </div>

            <div className="sm:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Launch Savings
                </p>
                <h3 className="mt-1 text-xl font-bold">
                  Ready-to-Use Demo Coupons &amp; Bundles
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Apply active promo codes directly in your cart and see exact
                  savings before placing an order.
                </p>
              </div>
              <Link
                href="/products?sort=price-asc"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold px-5 py-3 shrink-0 transition-colors"
              >
                Shop Deals
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
