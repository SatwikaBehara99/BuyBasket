import {
  BadgeCheck,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";

const features = [
  {
    icon: Truck,
    title: "Fast Delivery",
    description:
      "Reliable dispatch with transparent order tracking from confirmation to doorstep.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Pricing",
    description:
      "Every cart total, coupon discount, and stock unit is validated securely on the server.",
  },
  {
    icon: RotateCcw,
    title: "Easy Returns",
    description:
      "Simple order cancellation and return request workflows right inside your account.",
  },
  {
    icon: Headphones,
    title: "24×7 Support",
    description:
      "Dedicated order assistance and real-time status notifications whenever you need help.",
  },
];

export default function WhyChooseUs() {
  return (
    <section className="py-14 sm:py-16 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
            <BadgeCheck size={14} />
            Built for Reliability
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Why Shop With{" "}
            <span className="text-blue-600 dark:text-blue-400">BuyBasket</span>
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Clean browsing, transparent checkout math, and end-to-end order
            control in one cohesive storefront.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-200"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Icon size={22} />
                </div>

                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
