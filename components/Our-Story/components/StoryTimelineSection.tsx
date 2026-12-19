import Link from "next/link";
import {
  Compass,
  Eye,
  HeartHandshake,
  Layers,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Target,
  Truck,
} from "lucide-react";

const journeySteps = [
  {
    step: "01",
    title: "Unified Everyday Catalog",
    description:
      "Instead of navigating cluttered listings, BuyBasket organizes essentials across Grocery, Electronics, Fashion, Footwear, Home & Kitchen, Beauty, Sports, and Books with structured multi-level categories.",
    icon: Layers,
    accent: "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
  },
  {
    step: "02",
    title: "Honest Cart & Server-Verified Pricing",
    description:
      "Every variant price, coupon rule, delivery fee threshold, and stock quantity is validated securely on the server so the amount you see at checkout matches what is processed.",
    icon: ShieldCheck,
    accent:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
  },
  {
    step: "03",
    title: "End-to-End Customer Control",
    description:
      "From saving wishlist items and comparing specs side by side to tracking order milestones, managing addresses, and initiating cancellations or returns, shoppers stay informed at every step.",
    icon: Truck,
    accent: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
  },
  {
    step: "04",
    title: "Built for Both Shoppers & Operators",
    description:
      "Behind the storefront sits an integrated operations portal with live inventory monitoring, order management, coupon controls, review moderation, and transparent store analytics.",
    icon: Sparkles,
    accent:
      "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
  },
];

const values = [
  {
    title: "Clarity First",
    description:
      "Clean product layouts, upfront variant pricing, and clear stock indicators with no hidden surprises.",
    icon: Compass,
  },
  {
    title: "Dependable Operations",
    description:
      "Live database inventory, atomic order transactions, and honest status tracking from cart to delivery.",
    icon: PackageCheck,
  },
  {
    title: "Customer Respect",
    description:
      "Accessible Light and Dark themes, responsive mobile layouts, and straightforward cancellation and return workflows.",
    icon: HeartHandshake,
  },
];

export default function StoryTimelineSection() {
  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      {/* Mission & Vision */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Target size={24} />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
              Our Mission
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
              Make online shopping straightforward, transparent, and fast by
              combining curated multi-category products with accurate stock
              availability, reliable order tracking, and distraction-free design.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Eye size={24} />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
              Our Vision
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
              Deliver an everyday commerce platform where customers shop with
              confidence across any device and store administrators manage
              catalogs, fulfillment, and insights seamlessly in one place.
            </p>
          </div>
        </div>
      </section>

      {/* BuyBasket Journey */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
              Our Journey
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              How BuyBasket Works Together
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Built step by step around real e-commerce workflows—from product
              discovery to safe checkout and fulfillment.
            </p>
          </div>

          <div className="space-y-6">
            {journeySteps.map((item, idx) => {
              const Icon = item.icon;
              const reverse = idx % 2 === 1;
              return (
                <div
                  key={item.step}
                  className="grid md:grid-cols-12 items-center gap-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 p-6 sm:p-8"
                >
                  <div
                    className={`md:col-span-9 ${
                      reverse ? "md:order-2" : "md:order-1"
                    }`}
                  >
                    <span className="text-xs font-bold tracking-widest text-blue-600 dark:text-blue-400 uppercase">
                      Pillar {item.step}
                    </span>
                    <h3 className="mt-1.5 font-bold text-xl text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
                      {item.description}
                    </p>
                  </div>

                  <div
                    className={`md:col-span-3 flex justify-center ${
                      reverse
                        ? "md:order-1 md:justify-start"
                        : "md:order-2 md:justify-end"
                    }`}
                  >
                    <div
                      className={`flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs ${item.accent}`}
                    >
                      <Icon size={32} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Values & Customer Commitment */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            What Guides Us
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Core Values &amp; Customer Commitment
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {values.map((val) => {
            const Icon = val.icon;
            return (
              <div
                key={val.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                  <Icon size={22} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  {val.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {val.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-3xl bg-slate-900 dark:bg-slate-900 border border-slate-800 p-7 sm:p-10 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Our Promise
            </p>
            <h3 className="mt-1.5 text-2xl font-bold">
              Transparent Shopping From Discovery to Delivery
            </h3>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
              Explore live products, save favorites to your wishlist, compare
              variants side by side, and review every order calculation before
              confirming checkout.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 text-sm font-semibold shrink-0 transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      </section>
    </div>
  );
}
